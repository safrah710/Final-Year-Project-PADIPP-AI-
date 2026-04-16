import React, { useState } from "react";
import Sidebar from "./Sidebar";
import "../CSS/AddQuestions.css";
import toast from "react-hot-toast";
import axios from "axios";

export default function AddQuestions() {
  const [dept, setDept] = useState("");
  const [subjectname, setSubjectname] = useState("");
  const [exam, setExam] = useState("");
  const [year, setYear] = useState("");
  const [pdfFile, setPdfFile] = useState(null);

  // ✅ will store download link after upload
  const [downloadUrl, setDownloadUrl] = useState("");

  const years = [
    2019, 2020, 2021, 2022, 2023, 2024,
    2025, 2026, 2027, 2028, 2029, 2030,
  ];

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
    {
      dept: "MECH",
      subjects: [
        { code: "TOM", name: "Theory of Machines" },
        { code: "FM", name: "Fluid Mechanics" },
        { code: "HT", name: "Heat Transfer" },
        { code: "DM", name: "Design of Machine Elements" },
      ],
    },
    {
      dept: "CIVIL",
      subjects: [
        { code: "SA", name: "Structural Analysis" },
        { code: "SOM", name: "Strength of Materials" },
        { code: "FM", name: "Fluid Mechanics" },
        { code: "SURVEY", name: "Surveying" },
      ],
    },
    {
      dept: "IT",
      subjects: [
        { code: "CN", name: "Computer Networks" },
        { code: "WD", name: "Web Development" },
        { code: "DS", name: "Data Structures" },
        { code: "ML", name: "Machine Learning" },
      ],
    },
  ];

  const selectedDeptObj = deptSubjects.find((item) => item.dept === dept);
  const subjectsList = selectedDeptObj ? selectedDeptObj.subjects : [];

  // ✅ download pdf using blob (100% working)
  const handleDownloadPdf = async (url) => {
    try {
      const res = await axios.get(url, { responseType: "blob" });

      const blob = new Blob([res.data], { type: "application/pdf" });
      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "question-paper.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      window.URL.revokeObjectURL(blobUrl);
      toast.success("PDF downloaded ✅");
    } catch (err) {
      console.log(err);
      toast.error("Download failed ❌");
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    try {
      if (!pdfFile) {
        toast.error("Please select PDF file ❌");
        return;
      }

      const formData = new FormData();
      formData.append("dept", dept);
      formData.append("subjectname", subjectname);
      formData.append("exam", exam);
      formData.append("year", year);
      formData.append("pdf", pdfFile);

      const res = await axios.post("http://localhost:3000/Questions/add", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Question paper uploaded ✅");
      // ✅ clear form
      setDept("");
      setSubjectname("");
      setExam("");
      setYear("");
      setPdfFile(null);
    } catch (err) {
      console.log("UPLOAD ERROR:", err);
      toast.error(err.response?.data?.message || "Upload failed ❌");
    }
  };

  return (
    <>
      <Sidebar />

      <div className="addQPage">
        <div className="addQHeader">
          <h2>Add Questions</h2>
          <p>Upload previous year question paper and store it in database</p>
        </div>

        <div className="addQCard">
          <h3 className="cardTitle">Upload Question Paper</h3>

          <form className="addQForm" onSubmit={handleUpload}>
            <div className="formGroup">
              <label>Department</label>
              <select
                value={dept}
                onChange={(e) => {
                  setDept(e.target.value);
                  setSubjectname("");
                }}
                required
              >
                <option value="">-- Select Department --</option>
                {deptSubjects.map((item, index) => (
                  <option key={index} value={item.dept}>
                    {item.dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="formGroup">
              <label>Subject Name</label>
              <select
                value={subjectname}
                onChange={(e) => setSubjectname(e.target.value)}
                required
                disabled={!dept}
              >
                <option value="">
                  {dept ? "-- Select Subject --" : "Select Department First"}
                </option>

                {subjectsList.map((sub, index) => (
                  <option key={index} value={sub.name}>
                    {sub.code} - {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="formGroup">
              <label>Exam Type</label>
              <select value={exam} onChange={(e) => setExam(e.target.value)} required>
                <option value="">-- Select Exam --</option>
                <option value="CAT1">CAT 1</option>
                <option value="CAT2">CAT 2</option>
                <option value="SEM">Semester</option>
              </select>
            </div>

            <div className="formGroup">
              <label>Year</label>
              <select value={year} onChange={(e) => setYear(e.target.value)} required>
                <option value="">-- Select Year --</option>
                {years.map((item, index) => (
                  <option value={item} key={index}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="formGroup">
              <label>Upload Question Paper (PDF)</label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files[0])}
                required
              />
              {pdfFile && <p className="fileName">Selected: {pdfFile.name}</p>}
            </div>

            <div className="btnRow">
              <button type="submit" className="btnPrimary">
                Submit
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
