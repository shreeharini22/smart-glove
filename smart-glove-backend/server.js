const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// ====== Middleware ======
app.use(cors());
app.use(express.json());

// ====== MongoDB Connection ======
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 30000, // wait longer before timing out
  })
  .then(() => {
    console.log("✅ MongoDB Connected");
    registerTestUser(); // Run only after DB connects
  })
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// ====== User Schema ======
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const User = mongoose.model("User", userSchema);

// ====== Pre-register test user ======
const registerTestUser = async () => {
  try {
    const existingUser = await User.findOne({ username: "shree" });
    if (!existingUser) {
      const hashedPassword = await bcrypt.hash("968541", 10);
      const newUser = new User({ username: "shree", password: hashedPassword });
      await newUser.save();
      console.log("✅ Test user registered: shree / 968541");
    } else {
      console.log("ℹ Test user already exists");
    }
  } catch (err) {
    console.error("❌ Error registering test user:", err);
  }
};

// ====== Signup Route ======
app.post("/signup", async (req, res) => {
  try {
    const { username, password } = req.body;

    const existingUser = await User.findOne({ username });
    if (existingUser)
      return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ====== Login Route ======
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    console.log("Login attempt:", username, user);

    if (!user)
      return res.status(400).json({ message: "Invalid username or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid username or password" });

    res.status(200).json({ message: "Login successful" });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ====== Sensor Data Schema ======
const sensorSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  flexValue: Number,
  tremorValue: Number,
  heartRate: Number,
});

const SensorData = mongoose.model("SensorData", sensorSchema);

// ====== Route to Receive Data from ESP32 ======
app.post("/data", async (req, res) => {
  try {
    const { flexValue, tremorValue, heartRate } = req.body;
    const newData = new SensorData({ flexValue, tremorValue, heartRate });
    await newData.save();
    res.status(201).json({ message: "Data saved successfully" });
  } catch (err) {
    console.error("❌ Data save error:", err);
    res.status(500).json({ message: "Error saving data" });
  }
});

// ====== Route to View All Sensor Data ======
app.get("/data", async (req, res) => {
  try {
    const data = await SensorData.find().sort({ timestamp: -1 });
    res.json(data);
  } catch (err) {
    console.error("❌ Fetch error:", err);
    res.status(500).json({ message: "Error fetching data" });
  }
});

// ====== Default Route ======
app.get("/", (req, res) => {
  res.send("Smart Glove Backend Running ✅");
});

// ====== Start Server ======
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
