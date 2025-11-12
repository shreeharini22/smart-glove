import mongoose from "mongoose";

const tremorSchema = new mongoose.Schema({
  frequency: { type: Number, required: true },
  amplitude: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

const Tremor = mongoose.model("Tremor", tremorSchema);
export default Tremor;
