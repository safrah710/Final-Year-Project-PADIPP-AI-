import React, { useMemo, useState } from "react";
import Sidebar from "./Sidebar";
import "../CSS/GenerateQuestionPaper.css";
import axios from "axios";
import toast from "react-hot-toast";

export default function GenerateQuestion() {
  const [dept, setDept] = useState("");
  const [subjectname, setSubjectname] = useState("");
  const [exam, setExam] = useState("");

  const [loading, setLoading] = useState(false);
  const [bloomLoading, setBloomLoading] = useState(false);
  const [complexityLoading, setComplexityLoading] = useState(false);

  const [generatedPaper, setGeneratedPaper] = useState(null);
  const [totalTime, setTotalTime] = useState(null);
  const [overallDifficulty, setOverallDifficulty] = useState(null);

  const deptSubjects = [
    {
      dept: "CSE",
      subjects: [
        { code: "CN", name: "Computer Networks" },
        { code: "DBMS", name: "Database Management Systems" },
        { code: "OS", name: "Operating Systems" },
        { code: "SE", name: "Software Engineering" },
        { code: "AI", name: "Artificial Intelligence" },
      ],
    },
    {
      dept: "ECE",
      subjects: [
        { code: "DSP", name: "Digital Signal Processing" },
        { code: "EC", name: "Electronic Circuits" },
        { code: "VLSI", name: "VLSI Design" },
        { code: "CS", name: "Communication Systems" },
      ],
    },
    {
      dept: "EEE",
      subjects: [
        { code: "PS", name: "Power Systems" },
        { code: "EM", name: "Electrical Machines" },
        { code: "PE", name: "Power Electronics" },
        { code: "CS", name: "Control Systems" },
      ],
    },
  ];

  const selectedDeptObj = useMemo(
    () => deptSubjects.find((item) => item.dept === dept),
    [dept]
  );

  const subjectsList = selectedDeptObj ? selectedDeptObj.subjects : [];

  /* ============================
     GENERATE PAPER
  ============================ */
  const handleGenerate = async (e) => {
    e.preventDefault();

    if (!dept || !subjectname || !exam) {
      toast.error("Please fill all fields ❌");
      return;
    }

    try {
      setLoading(true);
      setGeneratedPaper(null);
      setTotalTime(null);
      setOverallDifficulty(null);

      const res = await axios.post(
        "http://localhost:3000/Questions/generate",
        { dept, subjectname, exam }
      );

      setGeneratedPaper(res.data.generatedPaper);
      toast.success("Question Paper Generated ✅");

    } catch (err) {
      toast.error("Generation failed ❌");
    } finally {
      setLoading(false);
    }
  };

  /* ============================
     BLOOM ANALYSIS
  ============================ */
  const handleBloomAnalysis = async () => {
    try {
      setBloomLoading(true);

      const res = await axios.post(
        "http://localhost:3000/Questions/analyze-bloom",
        { paper: generatedPaper }
      );

      setGeneratedPaper(res.data.paper);
      toast.success("Bloom Analysis Completed ✅");

    } catch {
      toast.error("Bloom analysis failed ❌");
    } finally {
      setBloomLoading(false);
    }
  };

  /* ============================
     COMPLEXITY ANALYSIS
  ============================ */
  const handleComplexityAnalysis = async () => {
    try {
      setComplexityLoading(true);

      const res = await axios.post(
        "http://localhost:3000/Questions/analyze-complexity",
        { paper: generatedPaper }
      );

      setGeneratedPaper(res.data.paper);
      setTotalTime(res.data.totalTime);
      setOverallDifficulty(res.data.overallDifficulty);

      toast.success("Complexity Analysis Completed ✅");

    } catch {
      toast.error("Complexity analysis failed ❌");
    } finally {
      setComplexityLoading(false);
    }
  };

  /* ============================
     UI
  ============================ */
  return (
    <>
      <Sidebar />

      <div className="genPage">
        <div className="genHeader">
          <h2>Generate Question Paper</h2>
        </div>

        {/* FORM */}
        <div className="genCard">
          <form onSubmit={handleGenerate}>
            <div className="genGrid">

              <div className="formGroup">
                <label>Department</label>
                <select
                  value={dept}
                  onChange={(e) => {
                    setDept(e.target.value);
                    setSubjectname("");
                  }}
                >
                  <option value="">-- Select Department --</option>
                  {deptSubjects.map((item, i) => (
                    <option key={i} value={item.dept}>
                      {item.dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGroup">
                <label>Subject</label>
                <select
                  value={subjectname}
                  onChange={(e) => setSubjectname(e.target.value)}
                  disabled={!dept}
                >
                  <option value="">-- Select Subject --</option>
                  {subjectsList.map((sub, i) => (
                    <option key={i} value={sub.name}>
                      {sub.code} - {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formGroup">
                <label>Exam</label>
                <select
                  value={exam}
                  onChange={(e) => setExam(e.target.value)}
                >
                  <option value="">-- Select Exam --</option>
                  <option value="CAT1">CAT 1</option>
                  <option value="CAT2">CAT 2</option>
                  <option value="SEM">Semester</option>
                </select>
              </div>
            </div>

            <button className="btnPrimary" type="submit" disabled={loading}>
              {loading ? "Generating..." : "Generate"}
            </button>
          </form>
        </div>

        {/* RESULT */}
        {generatedPaper && (
          <div className="genCard" style={{ marginTop: "20px" }}>
            <h3>Generated Paper</h3>

            {/* PART A */}
            <div className="paperBlock">
              <h4>PART - A</h4>
              <ol>
                {generatedPaper.partA.map((q, i) => (
                  <li key={i}>
                    {q.question} <b>({q.marks} marks)</b>

                    {q.bloom && (
                      <div style={{ color: "blue" }}>
                        Bloom: {q.bloom}
                      </div>
                    )}

                    {q.difficulty && (
                      <div style={{ color: "green" }}>
                        Difficulty: {q.difficulty} 
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>

            {/* PART B */}
            <div className="paperBlock">
              <h4>PART - B</h4>
              <ol>
                {generatedPaper.partB.map((q, i) => (
                  <li key={i}>
                    <b>({q.marks} marks)</b>

                    <div style={{ marginLeft: "20px" }}>
                      <b>(a)</b> {q.a}
                      {q.a_bloom && <div style={{ color: "blue" }}>Bloom: {q.a_bloom}</div>}
                      {q.a_difficulty && (
                        <div style={{ color: "green" }}>
                          Difficulty: {q.a_difficulty} 
                        </div>
                      )}
                    </div>

                    <div style={{ textAlign: "center" }}>(OR)</div>

                    <div style={{ marginLeft: "20px" }}>
                      <b>(b)</b> {q.b}
                      {q.b_bloom && <div style={{ color: "blue" }}>Bloom: {q.b_bloom}</div>}
                      {q.b_difficulty && (
                        <div style={{ color: "green" }}>
                          Difficulty: {q.b_difficulty}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* SUMMARY */}
            {totalTime !== null && (
              <div style={{ marginTop: "20px", padding: "10px", background: "#f3f3f3" }}>
                <b>Total Estimated Time:</b> {totalTime} minutes <br />
                <b>Overall Difficulty:</b> {overallDifficulty}%
              </div>
            )}

            {/* BUTTONS */}
            <div style={{ marginTop: "20px" }}>
              <button
                className="btnPrimary"
                onClick={handleBloomAnalysis}
                disabled={bloomLoading}
              >
                {bloomLoading ? "Analyzing..." : "Taxonomy Analysis"}
              </button>

              <button
                className="btnPrimary"
                onClick={handleComplexityAnalysis}
                disabled={complexityLoading}
                style={{ marginLeft: "10px" }}
              >
                {complexityLoading ? "Checking..." : "Check Complexity"}
              </button>
            </div>

          </div>
        )}
      </div>
    </>
  );
}
