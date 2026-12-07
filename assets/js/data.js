/* ==========================================================================
   PORTFOLIO CONTENT
   Every page is generated from this one object — edit it to personalise
   the site.
   ========================================================================== */
window.PORTFOLIO = {
  name: "Chodiboyina Poorna Shekar",
  role: "AI / Machine Learning Engineer",
  status: "Open to new opportunities",
  tagline:
    "I build AI applications end to end — from RAG pipelines and real-time computer vision to the APIs and React frontends that make them usable.",
  location: "Hyderabad, India",
  email: "ch.p.shekar@gmail.com",
  github: "https://github.com/shekar5625",
  linkedin: "https://www.linkedin.com/in/chodiboyina-poorna-shekar",
  resume: "", // optional: link to a PDF résumé, e.g. "assets/resume.pdf"
  focus: ["RAG & LLMs", "Computer Vision", "LangChain", "FastAPI", "Python", "PyTorch"],

  /* ---- "Now" box on the home page -------------------------------------- */
  now: {
    updated: "Nov 2026", // when you last edited this box
    current: [
      { title: "Building CelebMind, a multi-persona AI knowledge assistant", note: "RAG · persona-conditioned prompting" },
      { title: "AI/ML Certification Program", note: "IIT Guwahati, via Masai School" },
    ],
    recent: [
      { title: "Took part in the IQOO Hackathon", when: "Sep 2026" },
      { title: "Completed a Python internship at Knack Studios", when: "May 2026" },
      { title: "Took part in HackArena 3.0", when: "Feb 2026" },
    ],
  },

  /* ---- Experience page ------------------------------------------------- */
  experience: [
    {
      role: "Python Intern",
      company: "Knack Studios",
      location: "",
      period: "Mar 2026 — May 2026",
      points: [
        "Developed a RAG chatbot grounded in company documentation, giving users context-aware answers from the internal knowledge base.",
        "Built an AI-powered 2D-to-3D reconstruction pipeline using Zero123 for novel-view synthesis and OpenLRM for large reconstruction model inference, generating 3D meshes directly importable into Blender.",
        "Developed a React frontend for uploading images and previewing generated 3D models in the browser, making the pipeline accessible to non-technical users.",
      ],
      stack: ["Python", "Streamlit", "Qdrant", "Inngest", "LlamaIndex", "OpenAI", "PyTorch", "Hugging Face", "React.js", "FastAPI", "Claude"],
    },
    {
      role: "Freelance Web Developer",
      company: "The NXGEN Project (NGO)",
      location: "",
      period: "Jun 2025 — Aug 2025",
      points: [
        "Developed a full-stack web platform with responsive donation workflows, backend APIs and persistent data management.",
        "Integrated MySQL database operations for structured storage, retrieval and management of donation records.",
      ],
      stack: ["React.js", "Node.js", "Express.js", "MySQL", "JavaScript", "HTML5", "REST APIs"],
    },
  ],

  /* ---- Projects page --------------------------------------------------- */
  projects: [
    {
      title: "CelebMind — Multi-Persona AI Knowledge Assistant",
      description:
        "An interactive AI platform for contextual conversations with celebrity personas. A RAG pipeline retrieves from persona-specific knowledge repositories for knowledge-grounded responses, while persona-conditioned prompting adapts tone, communication style and conversational behaviour to each personality.",
      stack: ["Python", "React", "FastAPI", "LangChain", "OpenAI", "ChromaDB"],
      github: "",
      demo: "",
    },
    {
      title: "CScan — Crowd Attendance System",
      description:
        "A real-time multi-person face recognition pipeline (OpenVINO: detection → landmarks → re-identification) reaching 49 FPS for a single face and 22 FPS with 4 faces per 720p frame on CPU, with 98.8% identification accuracy across 7,484 test images. FAISS vector search over 10,000+ facial embeddings (1,680 identities) averages 0.45 ms retrieval latency.",
      stack: ["Python", "React", "FastAPI", "OpenCV", "OpenVINO", "PostgreSQL"],
      github: "",
      demo: "",
    },
  ],

  /* ---- Learning curve (home and Studies pages) --------------------------
     One entry per milestone. The curve plots the running total of items in
     `learned`, so it always climbs. date: "YYYY-MM" or "YYYY-MM-DD". */
  learning: [
    { date: "2025-06", title: "Full-stack web development", learned: ["React.js frontends", "Node.js & Express.js REST APIs", "MySQL data management"] },
    { date: "2026-01", title: "AWS AI Practitioner", learned: ["Passed the AWS AI Practitioner certification"] },
    { date: "2026-03", title: "Retrieval-augmented generation", learned: ["RAG over company documentation", "Vector search with Qdrant", "LlamaIndex"] },
    { date: "2026-05", title: "2D-to-3D reconstruction", learned: ["Novel-view synthesis with Zero123", "Large reconstruction models with OpenLRM", "Generating Blender-ready 3D meshes"] },
  ],

  /* ---- Studies page ---------------------------------------------------- */
  education: [
    {
      degree: "B.Tech in Computer Science",
      school: "GITAM University, Hyderabad, India",
      period: "Oct 2021 — Jun 2025",
      details: "",
      coursework: [],
    },
    {
      degree: "Senior Secondary (Class XII) — CBSE, MPC",
      school: "Pobul Reddy Public School, Hyderabad, India",
      period: "2019 — 2021",
      details: "",
      coursework: [],
    },
  ],
  certifications: [
    { name: "AWS AI Practitioner", issuer: "Amazon Web Services", year: "Jan 2026", link: "" },
    { name: "AI/ML Certification Program", issuer: "IIT Guwahati, via Masai School", year: "Ongoing", link: "" },
    { name: "120+ problems solved", issuer: "LeetCode", year: "", link: "" },
    { name: "Hackathons: IQOO Hackathon, HackArena 3.0, Anveshan", issuer: "Participant", year: "2025 — 2026", link: "" },
  ],
};
