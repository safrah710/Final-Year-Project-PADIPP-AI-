import express from "express";
import multer from "multer";
import Questionservice from "../Services/Questionservice.js";

const Questioncontroller = express.Router();

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") cb(null, true);
  else cb(new Error("Only PDF files allowed"), false);
};

const upload = multer({ storage, fileFilter });

Questioncontroller.post("/add", upload.single("pdf"), Questionservice.add);
Questioncontroller.get("/search", Questionservice.search);
Questioncontroller.post("/generate", Questionservice.generatePaper);
Questioncontroller.post("/analyze-bloom", Questionservice.analyzeBloom);
Questioncontroller.post("/analyze-complexity", Questionservice.analyzeComplexity);

export default Questioncontroller;
