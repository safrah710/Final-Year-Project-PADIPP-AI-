import QuestionPaper from "../Model/Questionpaper.js";
import cloudinary from "../config/cloudinary.js";
import fs from "fs";
import path from "path";
import axios from "axios";
import 'dotenv/config.js';

import { spawn } from "child_process";

const TEMP_DIR = path.join(process.cwd(), "temp");
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR);

/* =========================================
   ADD QUESTION PAPER
========================================= */
const add = async (req, res) => {
  try {
    const { dept, subjectname, exam, year } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).send({ message: "PDF file is required ❌" });
    }

    // Upload to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "question-papers",
          resource_type: "raw",
          format: "pdf",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    // Save to DB using Mongoose
    await QuestionPaper.create({
      dept,
      subjectname,
      exam,
      year: Number(year),
      pdfUrl: uploadResult.secure_url,
      createdAt: new Date(),
    });

    return res.status(200).send({
      message: "Question paper added ✅",
    });

  } catch (err) {
    return res.status(500).send({
      message: "Question not added ❌",
      error: err.message,
    });
  }
};

/* =========================================
   SEARCH
========================================= */
const search = async (req, res) => {
  try {
    const { dept, subjectname, exam, year } = req.query;

    let filter = {};
    if (dept) filter.dept = dept;
    if (subjectname) filter.subjectname = subjectname;
    if (exam) filter.exam = exam;
    if (year) filter.year = Number(year);

    const papers = await QuestionPaper.find(filter)
      .sort({ createdAt: -1 });

    return res.status(200).send(papers);

  } catch (err) {
    return res.status(500).send({
      message: "Search failed ❌",
      error: err.message
    });
  }
};

/* =========================================
   GENERATE PAPER
========================================= */

const downloadPdf = async (url, savePath) => {
  const res = await axios.get(url, { responseType: "arraybuffer" });
  fs.writeFileSync(savePath, res.data);
};

const runPythonML = (exam, pdfPaths) => {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), "python_ml", "generate_paper.py");
    const pythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");

    const py = spawn(pythonPath, [scriptPath, exam, ...pdfPaths]);

    let output = "";
    let error = "";

    py.stdout.on("data", data => output += data.toString());
    py.stderr.on("data", data => error += data.toString());

    py.on("close", code => {
      if (code !== 0) return reject(new Error(error));
      resolve(JSON.parse(output));
    });
  });
};

const generatePaper = async (req, res) => {
  let pdfPaths = [];

  try {
    const { dept, subjectname, exam } = req.body;

    const papers = await QuestionPaper.find({ dept, subjectname, exam })
      .sort({ year: -1 });

    if (!papers || papers.length < 2) {
      return res.status(400).send({
        message: "Minimum 2 previous papers required ❌"
      });
    }

    const selected = papers.slice(0, 3);

    for (let i = 0; i < selected.length; i++) {
      const localPath = path.join(TEMP_DIR, `qp_${Date.now()}_${i}.pdf`);
      await downloadPdf(selected[i].pdfUrl, localPath);
      pdfPaths.push(localPath);
    }

    const generatedPaper = await runPythonML(exam, pdfPaths);

    return res.status(200).send({
      message: "Generated successfully ✅",
      generatedPaper
    });

  } catch (err) {
    return res.status(500).send({
      message: "Generation failed ❌",
      error: err.message
    });
  } finally {
    pdfPaths.forEach(file => {
      try { fs.unlinkSync(file); } catch {}
    });
  }
};

/* =========================================
   BLOOM ANALYSIS
========================================= */

const runBloomModel = (questions) => {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), "python_ml", "bloom_predict.py");
    const pythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");

    const py = spawn(pythonPath, [scriptPath]);

    let output = "";
    let error = "";

    py.stdin.write(JSON.stringify({ questions }));
    py.stdin.end();

    py.stdout.on("data", data => output += data.toString());
    py.stderr.on("data", data => error += data.toString());

    py.on("close", code => {
      if (code !== 0) return reject(new Error(error));
      resolve(JSON.parse(output).results);
    });
  });
};

const analyzeBloom = async (req, res) => {
  try {
    const { paper } = req.body;

    let questions = [];
    paper.partA.forEach(q => questions.push(q.question));
    paper.partB.forEach(q => {
      questions.push(q.a);
      questions.push(q.b);
    });

    const results = await runBloomModel(questions);

    let index = 0;

    paper.partA = paper.partA.map(q => ({
      ...q,
      bloom: results[index++]?.bloom
    }));

    paper.partB = paper.partB.map(q => {
      const a = results[index++];
      const b = results[index++];
      return {
        ...q,
        a_bloom: a?.bloom,
        b_bloom: b?.bloom
      };
    });

    return res.status(200).send({
      message: "Bloom analysis completed ✅",
      paper
    });

  } catch (err) {
    return res.status(500).send({
      message: "Bloom analysis failed ❌",
      error: err.message
    });
  }
};

/* =========================================
   COMPLEXITY ANALYSIS
========================================= */

const runComplexityModel = (questions) => {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), "python_ml", "complexity_predict.py");
    const pythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");

    const py = spawn(pythonPath, [scriptPath]);

    let output = "";
    let error = "";

    py.stdin.write(JSON.stringify({ questions }));
    py.stdin.end();

    py.stdout.on("data", data => output += data.toString());
    py.stderr.on("data", data => error += data.toString());

    py.on("close", code => {
      if (code !== 0) return reject(new Error(error));
      resolve(JSON.parse(output).results);
    });
  });
};

const analyzeComplexity = async (req, res) => {
  try {
    const { paper } = req.body;

    let questions = [];

    paper.partA.forEach(q => {
      questions.push({ text: q.question, marks: q.marks });
    });

    paper.partB.forEach(q => {
      questions.push({ text: q.a, marks: q.marks });
      questions.push({ text: q.b, marks: q.marks });
    });

    const results = await runComplexityModel(questions);

    let index = 0;
    let totalTime = 0;
    let difficultyScore = 0;

    const levelMap = { Easy: 1, Medium: 2, Hard: 3 };

    paper.partA = paper.partA.map(q => {
      const r = results[index++];
      totalTime += r.time;
      difficultyScore += levelMap[r.difficulty] || 1;

      return {
        ...q,
        difficulty: r.difficulty,
        time: r.time
      };
    });

    paper.partB = paper.partB.map(q => {
      const a = results[index++];
      const b = results[index++];

      totalTime += a.time + b.time;
      difficultyScore +=
        (levelMap[a.difficulty] || 1) +
        (levelMap[b.difficulty] || 1);

      return {
        ...q,
        a_difficulty: a.difficulty,
        a_time: a.time,
        b_difficulty: b.difficulty,
        b_time: b.time
      };
    });

    const totalQuestions = results.length;

    const overallDifficulty = Math.round(
      (difficultyScore / (totalQuestions * 3)) * 100
    );

    return res.status(200).send({
      message: "Complexity analysis completed ✅",
      paper,
      totalTime,
      overallDifficulty
    });

  } catch (err) {
    return res.status(500).send({
      message: "Complexity analysis failed ❌",
      error: err.message
    });
  }
};

export default {
  add,
  search,
  generatePaper,
  analyzeBloom,
  analyzeComplexity
};