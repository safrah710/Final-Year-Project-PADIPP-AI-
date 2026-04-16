import mongoose from "mongoose";
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.URL);
    console.log("MongoDB connected with Mongoose ✅");
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};
export default connectDB;