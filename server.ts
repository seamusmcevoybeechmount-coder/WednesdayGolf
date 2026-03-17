import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";
import multer from "multer";
import { parse } from "csv-parse/sync";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || process.env.FIREBASE_CLIENT_E;
const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY || process.env.FIREBASE_PRIVATE_;
let privateKey = privateKeyRaw?.trim();

// Remove surrounding quotes if present
if (privateKey?.startsWith('"') && privateKey?.endsWith('"')) {
  privateKey = privateKey.substring(1, privateKey.length - 1);
}

// Replace literal \n with actual newlines
privateKey = privateKey?.replace(/\\n/g, '\n');

if (privateKey) {
  const hasNewlines = privateKey.includes('\n');
  const hasBeginHeader = privateKey.includes('-----BEGIN PRIVATE KEY-----');
  const hasEndHeader = privateKey.includes('-----END PRIVATE KEY-----');
  
  console.log("Private Key Debug Info:");
  console.log("- Length:", privateKey.length);
  console.log("- Contains newlines:", hasNewlines);
  console.log("- Contains BEGIN header:", hasBeginHeader);
  console.log("- Contains END header:", hasEndHeader);

  if (!hasNewlines && hasBeginHeader) {
    console.warn("CRITICAL: Private key is a single line but BEGIN header is present. Firestore WILL fail without newlines.");
    // We could try to force-insert newlines every 64 chars, but that's risky.
    // Better to warn the user to paste it correctly.
  }
}

if (clientEmail && !clientEmail.includes("@")) {
  console.error("CRITICAL: FIREBASE_CLIENT_EMAIL appears to be invalid or truncated:", clientEmail);
}

if (privateKey && !privateKey.includes("-----BEGIN PRIVATE KEY-----")) {
  console.error("CRITICAL: FIREBASE_PRIVATE_KEY does not appear to be a valid PEM key. It must start with '-----BEGIN PRIVATE KEY-----'");
}

let db: admin.firestore.Firestore;

if (projectId && clientEmail && privateKey) {
  try {
    console.log("Attempting to initialize Firebase Admin with Project ID:", projectId);
    if (admin.apps.length === 0) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    }
    db = admin.firestore();
    // Set a short settings timeout for the client itself if possible, 
    // but withTimeout handles it at the call level.
    console.log("Firebase Admin initialized successfully");
  } catch (e) {
    console.error("Firebase initialization error:", e);
  }
} else {
  console.warn("Firebase credentials missing or incomplete:");
  console.log("- Project ID:", projectId ? "Present" : "Missing");
  console.log("- Client Email:", clientEmail ? "Present" : "Missing");
  console.log("- Private Key:", privateKey ? "Present" : "Missing");
}

const checkDb = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!db) {
    return res.status(503).json({ 
      error: "Database not configured", 
      details: "Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in environment variables." 
    });
  }
  next();
};

const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 30000): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error("Database operation timed out")), timeoutMs)
    )
  ]);
};

const app = express();
app.use(express.json());

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// API Routes
app.get("/api/health", async (req, res) => {
  try {
    if (!db) {
      return res.json({ status: "unconfigured", message: "Firebase credentials missing" });
    }
    // Test connection with a slightly longer timeout for cold start
    console.log("Health check: Testing Firestore connection...");
    const users = await withTimeout(db.collection("users").count().get(), 10000);
    const courses = await withTimeout(db.collection("courses").count().get(), 10000);
    const competitions = await withTimeout(db.collection("competitions").count().get(), 10000);
    
    console.log("Health check: Firestore connection OK");
    res.json({ 
      status: "ok", 
      users: users.data().count, 
      courses: courses.data().count, 
      competitions: competitions.data().count 
    });
  } catch (e: any) {
    console.error("Health check failed:", e.message);
    // If it's a timeout, it might be a networking issue or invalid key
    res.json({ 
      status: "error", 
      error: e.message,
      details: e.message === "Database operation timed out" 
        ? "The database is taking too long to respond. This usually means the Service Account Email or Private Key is truncated/incorrect, or Firestore is not enabled in your project."
        : e.message
    });
  }
});

app.get("/api/users", checkDb, async (req, res) => {
  try {
    const snapshot = await withTimeout(db.collection("users").get());
    const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(users);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/users", checkDb, async (req, res) => {
  const { name, email, role, handicap_index, gender } = req.body;
  try {
    const docRef = await withTimeout(db.collection("users").add({
      name,
      email: email || null,
      role: role || 'guest',
      handicap_index: handicap_index || 0,
      gender: gender || 'male'
    }));
    res.json({ id: docRef.id });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/users/:id", checkDb, async (req, res) => {
  try {
    await db.collection("users").doc(req.params.id).delete();
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.put("/api/users/:id", checkDb, async (req, res) => {
  const { name, email, role, handicap_index, gender } = req.body;
  try {
    await db.collection("users").doc(req.params.id).update({
      name,
      email: email || null,
      role,
      handicap_index,
      gender
    });
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/api/courses", checkDb, async (req, res) => {
  try {
    const snapshot = await withTimeout(db.collection("courses").get());
    const courses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(courses);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/courses/upload", upload.single("file"), checkDb, async (req, res) => {
  try {
    const multerReq = req as any;
    if (!multerReq.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    
    let csvData = multerReq.file.buffer.toString('utf8');
    if (csvData.charCodeAt(0) === 0xFEFF) csvData = csvData.slice(1);

    const records = parse(csvData, { columns: true, skip_empty_lines: true, trim: true, bom: true });
    if (records.length === 0) return res.status(400).json({ error: "CSV is empty" });

    const normalizedRecords = records.map((r: any) => {
      const normalized: any = {};
      for (const key of Object.keys(r)) {
        const cleanKey = key.trim().replace(/\s+/g, '').toLowerCase();
        normalized[cleanKey] = r[key];
      }
      return normalized;
    });

    const first = normalizedRecords[0];
    const isHeathFormat = first.hasOwnProperty('holenumber');

    if (isHeathFormat) {
      const groups: Record<string, any[]> = {};
      normalizedRecords.forEach((r: any) => {
        const tee = r.holecolour || r.holecolor || 'Standard';
        const course = r.coursename || 'Heath Golf Club';
        const key = `${course} - ${tee}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(r);
      });

      const insertedIds = [];
      for (const [name, holesData] of Object.entries(groups)) {
        const firstHole = holesData[0];
        const rating = parseFloat(firstHole.courseslope || firstHole.rating) || parseFloat(req.body.rating) || 72.0;
        const slope = parseInt(firstHole.courserating || firstHole.slope) || parseInt(req.body.slope) || 113;
        
        const holes = holesData.map((r: any) => ({
          hole: parseInt(r.holenumber),
          par: parseInt(r.holepar),
          index: parseInt(r.holeindex),
          dist: parseInt(r.holeyardage) || parseInt(r.holemetres) || 0
        })).filter(h => !isNaN(h.hole)).sort((a, b) => a.hole - b.hole);

        if (holes.length > 0) {
          const docRef = await withTimeout(db.collection("courses").add({ name, slope, rating, holes }));
          insertedIds.push(docRef.id);
        }
      }
      res.json({ ids: insertedIds });
    } else {
      const courseName = req.body.name || "New Course";
      const slope = parseInt(req.body.slope) || 113;
      const rating = parseFloat(req.body.rating) || 72.0;
      
      const holes = normalizedRecords.map((r: any) => ({
        hole: parseInt(r.hole || r.holenumber),
        par: parseInt(r.par || r.holepar),
        index: parseInt(r.index || r.holeindex),
        dist: parseInt(r.dist || r.holeyardage || r.holemetres)
      })).filter(h => !isNaN(h.hole)).sort((a, b) => a.hole - b.hole);

      if (holes.length === 0) throw new Error("No valid holes found");

      const docRef = await withTimeout(db.collection("courses").add({ name: courseName, slope, rating, holes }));
      res.json({ id: docRef.id });
    }
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/courses/:id", checkDb, async (req, res) => {
  try {
    await db.collection("courses").doc(req.params.id).delete();
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/competitions", checkDb, async (req, res) => {
  try {
    const [compSnapshot, courseSnapshot] = await Promise.all([
      withTimeout(db.collection("competitions").get()),
      withTimeout(db.collection("courses").get())
    ]);

    const courseMap = new Map();
    courseSnapshot.docs.forEach(doc => {
      courseMap.set(doc.id, doc.data().name);
    });

    const comps = compSnapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data, 
        course_name: courseMap.get(data.course_id) || "Unknown Course" 
      };
    });
    res.json(comps);
  } catch (e: any) {
    console.error("Error fetching competitions:", e);
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/competitions", checkDb, async (req, res) => {
  const { name, second_name, course_id, date, time, format, allowance } = req.body;
  try {
    const docRef = await withTimeout(db.collection("competitions").add({
      name,
      second_name: second_name || null,
      course_id,
      date,
      time: time || null,
      format: format || 'stableford',
      allowance: allowance || 1.0,
      status: 'active',
      created_at: new Date().toISOString()
    }));
    res.json({ id: docRef.id });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/competitions/:id", checkDb, async (req, res) => {
  const compId = req.params.id;
  try {
    // Delete scores
    const scoresSnapshot = await db.collection("scores").where("competition_id", "==", compId).get();
    const batch = db.batch();
    scoresSnapshot.docs.forEach(doc => batch.delete(doc.ref));
    
    // Delete players
    const playersSnapshot = await db.collection("competitions").doc(compId).collection("players").get();
    playersSnapshot.docs.forEach(doc => batch.delete(doc.ref));
    
    // Delete competition
    batch.delete(db.collection("competitions").doc(compId));
    
    await batch.commit();
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/competitions/:id/players", checkDb, async (req, res) => {
  try {
    const snapshot = await db.collection("competitions").doc(req.params.id).collection("players").get();
    const playerConfigs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const playerIds = playerConfigs.map(p => p.id);
    
    if (playerIds.length === 0) return res.json([]);
    
    const usersSnapshot = await db.collection("users").where(admin.firestore.FieldPath.documentId(), "in", playerIds).get();
    const players = usersSnapshot.docs.map(doc => {
      const userData = doc.data();
      const config = playerConfigs.find(p => p.id === doc.id) as any;
      return { 
        id: doc.id, 
        ...userData, 
        comp_course_id: config?.course_id || null 
      };
    });
    res.json(players);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/competitions/:id/players", checkDb, async (req, res) => {
  const { player_id, course_id } = req.body;
  try {
    await db.collection("competitions").doc(req.params.id).collection("players").doc(player_id).set({ 
      joined: new Date(),
      course_id: course_id || null
    });
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/competitions/:id/players/:playerId", checkDb, async (req, res) => {
  try {
    await db.collection("competitions").doc(req.params.id).collection("players").doc(req.params.playerId).delete();
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/competitions/:id/leaderboard", checkDb, async (req, res) => {
  const compId = req.params.id;
  try {
    const compDoc = await db.collection("competitions").doc(compId).get();
    if (!compDoc.exists) return res.status(404).send("Not found");
    const competition = { id: compDoc.id, ...compDoc.data() } as any;
    
    const courseDoc = await db.collection("courses").doc(competition.course_id).get();
    const course = { id: courseDoc.id, ...courseDoc.data() } as any;
    const holes = course.holes;
    
    const playersSnapshot = await db.collection("competitions").doc(compId).collection("players").get();
    const playerConfigs = playersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
    const playerIds = playerConfigs.map(p => p.id);
    
    if (playerIds.length === 0) return res.json({ competition, leaderboard: [] });
    
    const usersSnapshot = await db.collection("users").where(admin.firestore.FieldPath.documentId(), "in", playerIds).get();
    const players = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

    const leaderboard = await Promise.all(players.map(async player => {
      const config = playerConfigs.find(p => p.id === player.id);
      const playerCourseId = config?.course_id || competition.course_id;
      
      const playerCourseDoc = await db.collection("courses").doc(playerCourseId).get();
      if (!playerCourseDoc.exists) return null;
      
      const playerCourse = { id: playerCourseDoc.id, ...playerCourseDoc.data() } as any;
      const holes = playerCourse.holes;

      const scoresSnapshot = await db.collection("scores")
        .where("competition_id", "==", compId)
        .where("player_id", "==", player.id)
        .get();
      const playerScores = scoresSnapshot.docs.map(doc => doc.data());
      
      const coursePar = holes.reduce((acc: number, h: any) => acc + h.par, 0);
      const slope = playerCourse.slope || 113;
      const rating = playerCourse.rating || coursePar;
      const allowance = competition.allowance || 1.0;

      const courseHcp = (player.handicap_index * (slope / 113)) + (rating - coursePar);
      const playingHcp = Math.round(courseHcp * allowance); 

      let totalStrokes = 0;
      let totalStableford = 0;
      let totalVPar = 0;

      holes.forEach((hole: any) => {
        const score = playerScores.find((s: any) => s.hole_number === hole.hole);
        if (score && score.shots > 0) {
          totalStrokes += score.shots;
          const strokesReceived = Math.floor(playingHcp / 18) + (hole.index <= (playingHcp % 18) ? 1 : 0);
          const netScore = score.shots - strokesReceived;
          const points = Math.max(0, hole.par - netScore + 2);
          totalStableford += points;
          if (netScore < hole.par) totalVPar += 1;
          else if (netScore > hole.par) totalVPar -= 1;
        }
      });

      return {
        id: player.id,
        name: player.name,
        hcp: player.handicap_index,
        playingHcp,
        strokes: totalStrokes,
        stableford: totalStableford,
        vpar: totalVPar
      };
    }));

    if (competition.format === 'stableford') leaderboard.sort((a, b) => b.stableford - a.stableford);
    else if (competition.format === 'vpar') leaderboard.sort((a, b) => b.vpar - a.vpar);
    else leaderboard.sort((a, b) => a.strokes - b.strokes);

    res.json({ competition, leaderboard });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/leaderboard/daily", checkDb, async (req, res) => {
  const date = req.query.date as string || new Date().toISOString().split('T')[0];
  try {
    const compSnapshot = await db.collection("competitions").where("date", "==", date).get();
    if (compSnapshot.empty) return res.json({ date, leaderboard: [] });

    const comps = compSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
    let allPlayers: any[] = [];

    for (const competition of comps) {
      const playersSnapshot = await db.collection("competitions").doc(competition.id).collection("players").get();
      const playerConfigs = playersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      const playerIds = playerConfigs.map(p => p.id);
      
      if (playerIds.length === 0) continue;
      
      const usersSnapshot = await db.collection("users").where(admin.firestore.FieldPath.documentId(), "in", playerIds).get();
      const players = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

      const compLeaderboard = await Promise.all(players.map(async player => {
        const config = playerConfigs.find(p => p.id === player.id);
        const playerCourseId = config?.course_id || competition.course_id;
        
        const playerCourseDoc = await db.collection("courses").doc(playerCourseId).get();
        if (!playerCourseDoc.exists) return null;
        
        const playerCourse = { id: playerCourseDoc.id, ...playerCourseDoc.data() } as any;
        const holes = playerCourse.holes;

        const scoresSnapshot = await db.collection("scores")
          .where("competition_id", "==", competition.id)
          .where("player_id", "==", player.id)
          .get();
        const playerScores = scoresSnapshot.docs.map(doc => doc.data());
        
        const coursePar = holes.reduce((acc: number, h: any) => acc + h.par, 0);
        const slope = playerCourse.slope || 113;
        const rating = playerCourse.rating || coursePar;
        const allowance = competition.allowance || 1.0;

        const courseHcp = (player.handicap_index * (slope / 113)) + (rating - coursePar);
        const playingHcp = Math.round(courseHcp * allowance); 

        let totalStrokes = 0;
        let totalStableford = 0;
        let totalVPar = 0;
        let maxHolePlayed = 0;

        holes.forEach((hole: any) => {
          const score = playerScores.find((s: any) => s.hole_number === hole.hole);
          if (score && score.shots > 0) {
            totalStrokes += score.shots;
            const strokesReceived = Math.floor(playingHcp / 18) + (hole.index <= (playingHcp % 18) ? 1 : 0);
            const netScore = score.shots - strokesReceived;
            const points = Math.max(0, hole.par - netScore + 2);
            totalStableford += points;
            if (netScore < hole.par) totalVPar += 1;
            else if (netScore > hole.par) totalVPar -= 1;
            if (hole.hole > maxHolePlayed) maxHolePlayed = hole.hole;
          }
        });

        return {
          id: player.id,
          name: player.name,
          hcp: player.handicap_index,
          courseHcp: Math.round(courseHcp),
          playingHcp,
          strokes: totalStrokes,
          stableford: totalStableford,
          vpar: totalVPar,
          maxHolePlayed,
          competitionName: competition.name
        };
      }));

      allPlayers = [...allPlayers, ...compLeaderboard.filter(p => p !== null)];
    }

    // Sort by stableford points descending
    allPlayers.sort((a, b) => b.stableford - a.stableford);

    // Assign rankings
    let currentRank = 0;
    let currentScore = -1;

    allPlayers.forEach((player, index) => {
      if (player.stableford !== currentScore) {
        currentRank++;
        currentScore = player.stableford;
      }
      player.rank = currentRank;
    });

    res.json({ date, leaderboard: allPlayers });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/scores", checkDb, async (req, res) => {
  const { competition_id, player_id } = req.query;
  try {
    let query: admin.firestore.Query = db.collection("scores").where("competition_id", "==", competition_id);
    if (player_id) {
      query = query.where("player_id", "==", player_id);
    }
    const snapshot = await query.get();
    const scores = snapshot.docs.map(doc => doc.data());
    res.json(scores);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/scores/sync", checkDb, async (req, res) => {
  const { scores } = req.body; 
  try {
    const batch = db.batch();
    for (const s of scores) {
      const scoreId = `${s.competition_id}_${s.player_id}_${s.hole_number}`;
      const scoreRef = db.collection("scores").doc(scoreId);
      batch.set(scoreRef, {
        competition_id: s.competition_id,
        player_id: s.player_id,
        hole_number: s.hole_number,
        shots: s.shots,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }
    await batch.commit();
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Global error:", err);
  res.status(err.status || 500).json({ 
    error: err.message || "An unexpected error occurred",
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

async function startServer() {
  const PORT = 3000;
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
