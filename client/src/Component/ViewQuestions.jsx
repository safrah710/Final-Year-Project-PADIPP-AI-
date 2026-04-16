import React, { useMemo, useState } from "react";
import Sidebar from "./Sidebar";
import "../CSS/ViewQuestions.css";
import axios from "axios";
import toast from "react-hot-toast";

export default function ViewQuestions() {
  const [dept, setDept] = useState("");
  const [subjectname, setSubjectname] = useState("");
  const [exam, setExam] = useState("");
  const [year, setYear] = useState("");

  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(false);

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
  const handleSearch = async () => {
    try {
      setLoading(true);

      const res = await axios.get("http://localhost:3000/Questions/search", {
        params: { dept, subjectname, exam, year },
      });

      setPapers(res.data || []);
    } catch (err) {
      console.log(err);
      toast.error("Failed to fetch question papers ❌");
    } finally {
      setLoading(false);
    }
  };
  const handleDownloadPdf = async (url, filename = "question-paper.pdf") => {
    try {
      const res = await axios.get(url, { responseType: "blob" });

      const blob = new Blob([res.data], { type: "application/pdf" });
      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      window.URL.revokeObjectURL(blobUrl);
      toast.success("Downloaded ✅");
    } catch (err) {
      console.log(err);
      toast.error("Download failed ❌");
    }
  };
  const clearFilters = () => {
    setDept("");
    setSubjectname("");
    setExam("");
    setYear("");
    setPapers([]);
  };
  const makeFileName = (paper) => {
    return `${paper.dept}-${paper.subjectname}-${paper.exam}-${paper.year}.pdf`
      .replaceAll(" ", "_");
  };
  return (
    <>
      <Sidebar />

      <div className="viewPage">

        <div className="viewHeader">
          <h2>View Question Papers</h2>
          <p>Filter and view previous year question papers easily</p>
        </div>
        <div className="filterCard">
          <h3 className="filterTitle">Filter Papers</h3>

          <div className="filterGrid">
            <div className="formGroup">
              <label>Department</label>
              <select
                value={dept}
                onChange={(e) => {
                  setDept(e.target.value);
                  setSubjectname("");
                }}
              >
                <option value="">-- All Departments --</option>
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
                disabled={!dept}
              >
                <option value="">
                  {dept ? "-- All Subjects --" : "Select Department First"}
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
              <select value={exam} onChange={(e) => setExam(e.target.value)}>
                <option value="">-- All Exams --</option>
                <option value="CAT1">CAT 1</option>
                <option value="CAT2">CAT 2</option>
                <option value="SEM">Semester</option>
              </select>
            </div>

            <div className="formGroup">
              <label>Year</label>
              <select value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">-- All Years --</option>
                {years.map((y, index) => (
                  <option key={index} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="filterActions">
            <button className="btnPrimary" type="button" onClick={handleSearch}>
              {loading ? "Searching..." : "Search"}
            </button>

            <button className="btnOutline" type="button" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>
        <div className="paperSection">
          <h3 className="paperTitle">Results ({papers.length})</h3>

          {loading ? (
            <div className="emptyBox">
              <p>Loading...</p>
            </div>
          ) : papers.length === 0 ? (
            <div className="emptyBox">
              <p>No question papers found ✅</p>
              <span>Select filters and click search.</span>
            </div>
          ) : (
            <div className="paperGrid">
              {papers.map((paper) => (
                <div className="paperCard" key={paper._id}>
                  <div className="paperTop">
                    <span className="tagDept">{paper.dept}</span>
                    <span className="tagExam">{paper.exam}</span>
                  </div>

                  <h4 className="paperSubject">{paper.subjectname}</h4>

                  <div className="paperMeta">
                    <p>
                      <b>Year:</b> {paper.year}
                    </p>
                  </div>

                  <div className="paperBtns">
                    <button
                      className="btnPrimary"
                      onClick={() => window.open(paper.pdfUrl, "_blank")}
                    >
                      View
                    </button>

                    <button
                      className="btnOutline"
                      onClick={() =>
                        handleDownloadPdf(
                          paper.pdfDownloadUrl || paper.pdfUrl,
                          makeFileName(paper)
                        )
                      }
                    >
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
