from __future__ import annotations

SEED_KNOWLEDGE_DOCUMENTS = [
    # ============================================================
    # 1. CAREER REQUIREMENT & LICENSING DOCUMENTS
    #    (content_kind = "career_requirement")
    # ============================================================
    {
        "id": "seed-dgca-india-cpl",
        "title": "Commercial Pilot Licensing (CPL) Eligibility & Flight Training — India (DGCA)",
        "domain": "aviation",
        "content_kind": "career_requirement",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Commercial Pilot", "Airline Pilot", "Aviation"],
        "relevant_topics": ["CPL", "DGCA", "air navigation", "aviation meteorology", "air regulations", "flight training"],
        "description": "Official DGCA licensing rules, ground exam subjects, medical assessments, and 200-hour flying requirements for Commercial Pilot aspirants in India.",
        "publisher": "Directorate General of Civil Aviation (DGCA), Government of India",
        "source_url": "https://www.dgca.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "To become a Commercial Pilot (CPL) in India under DGCA CAR requirements, candidates must "
            "complete 10+2 with Physics and Mathematics from a recognized board, obtain a Class 2 Medical "
            "followed by Class 1 Medical assessment from DGCA-approved medical examiners, pass DGCA ground "
            "subjects (Air Navigation, Aviation Meteorology, Air Regulations, Technical General, Technical Specific, "
            "and Radio Telephony Restricted - RTR), and complete a minimum of 200 hours of flying training "
            "at a DGCA-approved Flying Training Organization (FTO). Self-study prepares candidates for ground exams "
            "only; actual licensing strictly requires certified flight hours, medical fitness, and official DGCA exams."
        ),
    },
    {
        "id": "seed-nmc-india-doctor",
        "title": "Medical Doctor (MBBS) Licensing & NEET Eligibility — India (NMC)",
        "domain": "medicine",
        "content_kind": "career_requirement",
        "resource_type": "Official Documentation",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Doctor", "Physician", "Medical Officer", "Surgeon"],
        "relevant_topics": ["MBBS", "NEET", "medical licensing", "NMC", "clinical internship"],
        "description": "Statutory pathway to become a licensed medical doctor in India including NEET-UG, MBBS degree, internship, and State Medical Council registration.",
        "publisher": "National Medical Commission (NMC), India",
        "source_url": "https://www.nmc.org.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "Becoming a licensed medical doctor in India requires completing 10+2 with Physics, Chemistry, and "
            "Biology/Biotechnology, qualifying the NEET-UG entrance examination, completing a 5.5-year MBBS degree "
            "(4.5 years academic + 1 year Compulsory Rotating Medical Internship) at an NMC-recognized medical college, "
            "and obtaining registration with the State Medical Council / National Medical Register (and NExT/licensing "
            "examinations as notified). Independent online study cannot substitute for accredited medical degree "
            "training, clinical rotations, or statutory licensing."
        ),
    },
    {
        "id": "seed-us-medicine-usmle",
        "title": "Physician Licensing Pathway (MD/DO & USMLE) — United States",
        "domain": "medicine",
        "content_kind": "career_requirement",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Doctor", "Physician", "Surgeon"],
        "relevant_topics": ["USMLE", "MD", "DO", "residency", "medical license", "MCAT"],
        "description": "US medical licensure overview covering pre-med coursework, MCAT, accredited medical school, USMLE Steps, and residency.",
        "publisher": "Federation of State Medical Boards & USMLE",
        "source_url": "https://www.usmle.org/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "United States",
        "verified": True,
        "content": (
            "Practicing as a physician in the United States requires an accredited undergraduate degree with pre-med "
            "coursework, MCAT, graduation from an accredited MD or DO medical school, passing USMLE Steps 1, 2 CK, and 3 "
            "(or COMLEX-USA), completing an ACGME-accredited residency program, and obtaining a state medical license."
        ),
    },
    {
        "id": "seed-india-law-bci",
        "title": "Advocate & Legal Practice Eligibility — India (Bar Council of India)",
        "domain": "law",
        "content_kind": "career_requirement",
        "resource_type": "Official Documentation",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Lawyer", "Advocate", "Legal Counsel"],
        "relevant_topics": ["LLB", "AIBE", "Bar Council of India", "advocate enrollment", "legal practice"],
        "description": "Requirements to practice law in India: recognized LL.B. degree, State Bar Council enrollment, and All India Bar Examination (AIBE).",
        "publisher": "Bar Council of India",
        "source_url": "https://www.barcouncilofindia.org/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "To practice law as an advocate in India, candidates must earn a recognized LL.B. degree (3-year LL.B. "
            "after graduation or 5-year integrated LL.B. after 10+2), enroll with a State Bar Council, and pass the "
            "All India Bar Examination (AIBE) conducted by the Bar Council of India to receive a Certificate of Practice."
        ),
    },
    {
        "id": "seed-india-ca-icai",
        "title": "Chartered Accountant (CA) Qualification Pathway — India (ICAI)",
        "domain": "finance_accounting",
        "content_kind": "career_requirement",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Chartered Accountant", "CA", "Auditor", "Accountant"],
        "relevant_topics": ["ICAI", "CA Foundation", "CA Intermediate", "CA Final", "articleship", "accounting", "taxation"],
        "description": "Official ICAI pathway through CA Foundation, Intermediate, ICITSS, Articleship, and Final exams.",
        "publisher": "Institute of Chartered Accountants of India (ICAI)",
        "source_url": "https://www.icai.org/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "The Chartered Accountant (CA) credential in India is regulated by ICAI under the Chartered Accountants Act. "
            "Candidates progress through CA Foundation (or Direct Entry for eligible graduates), CA Intermediate, "
            "Information Technology & Soft Skills training (ICITSS), mandatory 2-year practical Articleship under a "
            "practicing CA, AICITSS, and CA Final examinations before applying for ICAI membership."
        ),
    },
    {
        "id": "seed-civil-mechanical-pe",
        "title": "Civil & Mechanical Engineering Degree & Professional Licensing Overview",
        "domain": "engineering",
        "content_kind": "career_requirement",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Civil Engineer", "Mechanical Engineer", "Structural Engineer"],
        "relevant_topics": ["statics", "dynamics", "mechanics of materials", "CAD", "FE exam", "PE licensure", "building codes"],
        "description": "Overview of degree accreditation, core engineering fundamentals, and FE/PE licensure for civil and mechanical engineers.",
        "publisher": "Washington Accord / NCEES / Statutory Engineering Councils",
        "source_url": "https://ncees.org/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "Global",
        "verified": True,
        "content": (
            "Core civil and mechanical engineering roles typically require an accredited bachelor's degree in engineering "
            "(B.E./B.Tech/B.S.), mastery of engineering mathematics, statics, dynamics, mechanics of materials, "
            "thermodynamics/fluid mechanics, CAD/CAE tools, and regional building/safety codes. Signing off public "
            "structural or regulated engineering designs often requires formal licensure (such as FE/PE in the US or "
            "Chartered/Professional Engineer registration regionally)."
        ),
    },

    # ============================================================
    # 2. EDUCATIONAL STUDY RESOURCES (content_kind = "study_resource")
    #    Authoritative, publicly accessible materials across diverse careers
    # ============================================================
    {
        "id": "study-isro-bhuvan-gis",
        "title": "ISRO Bhuvan Geospatial Platform — GIS for Governance & Public Administration",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "IPS", "Public Administrator", "Urban Planner", "Civil Engineer"],
        "relevant_topics": ["GIS", "public administration", "Bhuvan", "ISRO", "geospatial", "governance", "district planning", "rural development", "disaster management", "remote sensing", "e-governance"],
        "description": "ISRO's national geospatial portal offering open satellite maps, thematic layers, and public-sector GIS applications for Indian governance, watershed planning, and disaster management.",
        "publisher": "National Remote Sensing Centre (NRSC), ISRO",
        "source_url": "https://bhuvan.nrsc.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "Bhuvan is ISRO's Indian Geo-Platform supporting Geographic Information Systems (GIS) and remote sensing "
            "for public administration, e-governance, district planning, rural development, agricultural monitoring, "
            "urban infrastructure mapping, watershed management, and disaster response. Public administrators and IAS "
            "aspirants use Bhuvan to understand spatial decision support systems, land-use tracking, asset geotagging "
            "under government schemes such as MGNREGA, and satellite-based flood and drought monitoring."
        ),
    },
    {
        "id": "study-iirs-gis-outreach",
        "title": "IIRS / ISRO Distance Learning: Remote Sensing, GIS & Geospatial Applications",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Course",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "GIS Analyst", "Urban Planner", "Civil Engineer", "Environmental Scientist"],
        "relevant_topics": ["GIS", "remote sensing", "geospatial technology", "GPS", "GNSS", "public administration", "disaster management", "urban planning", "governance", "ISRO", "IIRS"],
        "description": "Free structured online courses and lecture materials from the Indian Institute of Remote Sensing (ISRO) covering GIS basics, spatial analysis, and governance applications.",
        "publisher": "Indian Institute of Remote Sensing (IIRS), ISRO",
        "source_url": "https://www.iirs.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "The Indian Institute of Remote Sensing (IIRS), a unit of ISRO, offers free outreach and MOOC courses on "
            "Geographic Information Systems (GIS), Remote Sensing, Global Navigation Satellite Systems (GNSS), and "
            "geospatial applications in disaster risk reduction, urban and regional planning, agriculture, forestry, "
            "water resources, and public administration. Modules include fundamentals of vector and raster data, "
            "spatial databases, thematic mapping, and open-source GIS workflows suitable for beginners and administrators."
        ),
    },
    {
        "id": "study-nrsc-disaster-gis",
        "title": "NRSC National Remote Sensing Centre — Disaster Management & Spatial Decision Support",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "IPS", "Disaster Management Specialist", "Civil Servant"],
        "relevant_topics": ["GIS", "disaster management", "remote sensing", "flood mapping", "drought monitoring", "district administration", "public infrastructure", "NRSC", "ISRO"],
        "description": "Official NRSC resources demonstrating how satellite imagery and GIS support flood response, cyclone tracking, drought assessment, and district-level administration in India.",
        "publisher": "National Remote Sensing Centre (NRSC), ISRO",
        "source_url": "https://www.nrsc.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "NRSC provides operational geospatial services for India's Disaster Management Support Program (DMSP), "
            "including near-real-time flood inundation mapping, landslide hazard zonation, forest fire alerts, "
            "cyclone impact assessment, and agricultural drought monitoring. Understanding NRSC's spatial datasets "
            "and GIS workflows is directly applicable to district collectors, civil servants, and public administrators "
            "coordinating emergency response, relief allocation, and resilient rural and urban infrastructure planning."
        ),
    },
    {
        "id": "study-upsc-official-syllabus",
        "title": "UPSC Civil Services Examination (IAS / IPS) Official Syllabus & Previous Papers",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Exam Paper",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "IPS", "Indian Police Service", "Civil Servant"],
        "relevant_topics": ["UPSC", "IAS", "IPS", "public administration", "governance", "polity", "geography", "disaster management", "ethics", "science and technology", "e-governance"],
        "description": "Official UPSC portal providing the Civil Services Preliminary and Mains syllabus, exam notifications, and previous years' question papers.",
        "publisher": "Union Public Service Commission (UPSC), Government of India",
        "source_url": "https://www.upsc.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "The Union Public Service Commission (UPSC) publishes the official syllabus, notifications, and previous "
            "question papers for the Civil Services Examination (IAS, IPS, IFS, and allied services). General Studies "
            "Paper I covers Indian geography, resources, and urbanization; Paper II covers governance, constitution, "
            "polity, and public administration; Paper III covers infrastructure, environment, disaster management, "
            "and science and technology including space, GIS, and e-governance applications."
        ),
    },
    {
        "id": "study-ignou-public-admin",
        "title": "IGNOU eGyanKosh — Public Administration, Governance & Planning Study Material",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Textbook",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "Public Administrator", "Policy Analyst"],
        "relevant_topics": ["public administration", "governance", "district administration", "rural development", "urban planning", "e-governance", "public policy", "IGNOU", "GIS"],
        "description": "Open-access university textbooks and course units from IGNOU covering Indian administration, district governance, rural development, and spatial planning concepts.",
        "publisher": "Indira Gandhi National Open University (IGNOU)",
        "source_url": "https://egyankosh.ac.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "IGNOU's eGyanKosh digital repository provides free self-learning textbooks for Bachelor's and Master's "
            "programs in Public Administration, Geography, Rural Development, and Disaster Management. Core units "
            "explain administrative theory, district collector responsibilities, Panchayati Raj institutions, "
            "citizen-centric e-governance, project planning, and geospatial techniques including GIS and remote "
            "sensing for regional and rural development."
        ),
    },
    {
        "id": "study-swayam-nptel-gis",
        "title": "SWAYAM / NPTEL — Geographic Information Systems (GIS) & Public Policy Courses",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Course",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "Civil Engineer", "Urban Planner", "GIS Analyst", "Policy Analyst"],
        "relevant_topics": ["GIS", "geographic information systems", "spatial analysis", "remote sensing", "public policy", "urban planning", "infrastructure", "NPTEL", "SWAYAM"],
        "description": "Free video lectures and assignments from IITs and central universities on GIS fundamentals, mapping, spatial modeling, and public administration.",
        "publisher": "NPTEL & SWAYAM, Ministry of Education, India",
        "source_url": "https://swayam.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "SWAYAM and NPTEL host free online courses taught by IIT and university faculty covering Geographic "
            "Information Systems (GIS), Digital Image Processing, Remote Sensing, Public Policy, Governance, and "
            "Infrastructure Planning. Learners gain structured video lectures, reading notes, and practice problems "
            "covering coordinate systems, map projections, vector/raster analysis, and real-world planning case studies."
        ),
    },
    {
        "id": "study-ncert-geospatial-geo",
        "title": "NCERT Geography & Practical Geospatial Techniques Textbooks",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Textbook",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "IPS", "Geography Student", "Urban Planner"],
        "relevant_topics": ["geography", "GIS", "spatial information technology", "maps", "remote sensing", "NCERT", "disaster management", "Indian economy"],
        "description": "Foundational NCERT textbooks including Practical Work in Geography chapters on spatial information technology, GIS, maps, and Indian physical/human geography.",
        "publisher": "National Council of Educational Research and Training (NCERT)",
        "source_url": "https://ncert.nic.in/textbook.php",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "NCERT publishes free official school textbooks widely used as the starting foundation for UPSC Civil "
            "Services (IAS/IPS). The Class 12 Practical Work in Geography volume specifically introduces Spatial "
            "Information Technology, Geographic Information Systems (GIS), spatial vs. attribute data, raster and "
            "vector data models, map overlays, and basic GIS applications in resource management and planning."
        ),
    },
    {
        "id": "study-data-gov-in",
        "title": "Open Government Data (OGD) Platform India — Public Datasets for Governance",
        "domain": "public_administration",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["IAS", "Indian Administrative Service", "Data Scientist", "Policy Analyst", "Urban Planner"],
        "relevant_topics": ["open data", "governance", "public administration", "datasets", "India", "evidence-based policy", "GIS", "demographics", "infrastructure"],
        "description": "Official Government of India portal providing open public datasets on demographics, agriculture, health, transport, and rural/urban infrastructure.",
        "publisher": "National Informatics Centre (NIC), Government of India",
        "source_url": "https://data.gov.in/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "India",
        "verified": True,
        "content": (
            "The Open Government Data (OGD) Platform India aggregates publicly accessible datasets from Indian "
            "ministries and state departments covering census demographics, rural roads, health centers, schools, "
            "agriculture, water resources, and urban governance. Learners studying public administration, data analysis, "
            "or GIS can practice combining tabular datasets with maps for district-level policy insights."
        ),
    },
    {
        "id": "study-nist-cybersecurity-nice",
        "title": "NICE Workforce Framework for Cybersecurity Roles & Competencies",
        "domain": "cybersecurity",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Cybersecurity Analyst", "Security Engineer", "SOC Analyst", "Penetration Tester"],
        "relevant_topics": ["cybersecurity", "networking", "SIEM", "incident response", "cryptography", "OWASP", "IAM", "vulnerability assessment", "NICE framework"],
        "description": "Authoritative NIST reference mapping cybersecurity roles, networking fundamentals, incident response, and security operations competencies.",
        "publisher": "National Institute of Standards and Technology (NIST)",
        "source_url": "https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center",
        "publication_date": "2024-03-01",
        "geographical_applicability": "Global",
        "verified": True,
        "content": (
            "The NIST NICE Cybersecurity Workforce Framework categorizes cybersecurity competencies across networking "
            "fundamentals (TCP/IP, DNS, firewalls), operating systems (Linux/Windows internals), security operations "
            "and SIEM monitoring, vulnerability assessment, identity and access management, cryptography, incident "
            "response, and OWASP application security principles. Hands-on lab practice and documented incident analysis "
            "are core indicators of readiness alongside vendor-neutral foundations."
        ),
    },
    {
        "id": "study-acm-ieee-se-cs",
        "title": "ACM/IEEE Computer Science & Software Engineering Core Competencies",
        "domain": "software_engineering",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Software Engineer", "Full-Stack Developer", "Backend Developer", "Computer Scientist"],
        "relevant_topics": ["programming", "data structures", "algorithms", "SQL", "databases", "operating systems", "Git", "CI/CD", "API design", "software architecture"],
        "description": "Core computer science and software engineering curriculum guidelines covering programming, algorithms, databases, testing, and system design.",
        "publisher": "ACM & IEEE Computer Society",
        "source_url": "https://www.acm.org/education/curricula-recommendations",
        "publication_date": "2023-12-01",
        "geographical_applicability": "Global",
        "verified": True,
        "content": (
            "Foundational software engineering competencies include programming fundamentals, data structures and algorithms, "
            "discrete mathematics, operating systems, databases and SQL, software architecture and design patterns, "
            "automated testing, version control (Git), CI/CD, API design, and collaborative code review."
        ),
    },
    {
        "id": "study-python-ml-ds",
        "title": "Scikit-Learn User Guide — Python, Machine Learning & Data Science Foundations",
        "domain": "ai_data_science",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Machine Learning Engineer", "Data Scientist", "AI Engineer", "Data Analyst"],
        "relevant_topics": ["Python", "machine learning", "data science", "NumPy", "Pandas", "Scikit-Learn", "PyTorch", "statistics", "linear algebra", "MLOps", "cross-validation"],
        "description": "Official Scikit-Learn guide covering supervised/unsupervised machine learning, feature engineering, model evaluation, and Python workflows.",
        "publisher": "Python Software Foundation & Scikit-Learn Documentation",
        "source_url": "https://scikit-learn.org/stable/user_guide.html",
        "publication_date": "2024-01-01",
        "geographical_applicability": "Global",
        "verified": True,
        "content": (
            "Machine Learning and Data Science roles build on Python programming, linear algebra, probability and statistics, "
            "SQL and relational data modeling, vectorized data manipulation (NumPy/Pandas), exploratory analysis, supervised "
            "and unsupervised modeling (Scikit-Learn), deep learning frameworks (PyTorch), rigorous cross-validation, "
            "error analysis, and reproducible ML deployment/MLOps."
        ),
    },
    {
        "id": "study-quantum-qiskit",
        "title": "IBM Quantum & Qiskit Documentation — Quantum Computing Engineering",
        "domain": "quantum_computing",
        "content_kind": "study_resource",
        "resource_type": "Official Documentation",
        "difficulty_level": "Intermediate",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Quantum Computing Engineer", "Quantum Researcher", "Physicist"],
        "relevant_topics": ["quantum computing", "Qiskit", "qubits", "quantum circuits", "quantum algorithms", "Grover", "Shor", "linear algebra", "error mitigation"],
        "description": "Official IBM Quantum learning documentation covering qubits, quantum gates, circuits, core algorithms, and hardware execution with Qiskit.",
        "publisher": "IBM Quantum / Qiskit Documentation",
        "source_url": "https://docs.quantum.ibm.com/",
        "publication_date": "2024-01-01",
        "geographical_applicability": "Global",
        "verified": True,
        "content": (
            "Quantum computing engineering requires complex vector spaces and linear algebra (unitary matrices, eigenvalues, "
            "tensor products), quantum mechanics postulates (superposition, entanglement, measurement), quantum gates and "
            "circuits, foundational algorithms (Deutsch-Jozsa, Grover, QFT, Shor, VQE/QAOA), noise & error mitigation, "
            "and circuit simulation/hardware execution using frameworks such as Qiskit or Cirq alongside Python."
        ),
    },
    {
        "id": "study-mobile-photography",
        "title": "Smartphone & Digital Photography Core Craft & Visual Composition",
        "domain": "creative_arts",
        "content_kind": "study_resource",
        "resource_type": "Tutorial",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Photographer", "Mobile Photographer", "Visual Storyteller", "Content Creator"],
        "relevant_topics": ["photography", "smartphone photography", "exposure triangle", "ISO", "shutter speed", "lighting", "composition", "color grading", "Lightroom", "portfolio"],
        "description": "Practical guide to smartphone and digital photography fundamentals including exposure, lighting, framing, mobile editing, and building a portfolio.",
        "publisher": "Open Photography & Visual Literacy Guides",
        "source_url": "",
        "publication_date": "2024-01-01",
        "geographical_applicability": "Global",
        "verified": False,
        "content": (
            "Photography using only a smartphone relies on mastering exposure triangle concepts (ISO, shutter speed, "
            "fixed-aperture computational control), natural and directional lighting, composition rules (rule of thirds, "
            "leading lines, framing, negative space), manual/RAW capture apps, color grading and non-destructive mobile "
            "editing (e.g., Lightroom Mobile/Snapseed), visual storytelling, and building a cohesive themed portfolio."
        ),
    },
    {
        "id": "study-graphic-design-mdn-basics",
        "title": "Visual Design, Typography & Color Fundamentals Guide",
        "domain": "design",
        "content_kind": "study_resource",
        "resource_type": "Tutorial",
        "difficulty_level": "Beginner",
        "language": "English",
        "cost_tier": "Free",
        "applicable_careers": ["Graphic Designer", "UX Designer", "Product Designer", "UI Designer"],
        "relevant_topics": ["graphic design", "typography", "color theory", "layout", "grid systems", "visual hierarchy", "branding", "accessibility", "contrast"],
        "description": "Core visual design concepts covering typography, color contrast, grid layouts, branding principles, and accessible visual hierarchy.",
        "publisher": "MDN Web Docs & Open Design Guides",
        "source_url": "https://developer.mozilla.org/en-US/docs/Learn_web_development",
        "publication_date": "2024-01-01",
        "geographical_applicability": "Global",
        "verified": True,
        "content": (
            "Graphic design and visual communication rely on typography hierarchy, font pairing, color theory and WCAG "
            "contrast, grid systems, white space, composition, brand identity systems, vector illustration, and "
            "accessible design workflows across print and digital media."
        ),
    },
]
