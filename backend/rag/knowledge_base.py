from __future__ import annotations

SEED_KNOWLEDGE_DOCUMENTS = [
    {
        "id": "seed-dgca-india-cpl",
        "title": "Commercial Pilot Licensing (CPL) Eligibility & Flight Training — India (DGCA)",
        "domain": "aviation",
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
        "id": "seed-nist-cybersecurity-nice",
        "title": "NICE Workforce Framework for Cybersecurity Roles & Competencies",
        "domain": "cybersecurity",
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
        "id": "seed-acm-ieee-se-cs",
        "title": "ACM/IEEE Computer Science & Software Engineering Core Competencies",
        "domain": "software_engineering",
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
        "id": "seed-python-ml-ds",
        "title": "Python, Machine Learning & Data Science Engineering Foundations",
        "domain": "ai_data_science",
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
        "id": "seed-quantum-qiskit",
        "title": "Quantum Computing Engineering Fundamentals & Linear Algebra",
        "domain": "quantum_computing",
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
        "id": "seed-civil-mechanical-pe",
        "title": "Civil & Mechanical Engineering Degree & Professional Licensing Overview",
        "domain": "engineering",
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
    {
        "id": "seed-mobile-photography",
        "title": "Smartphone & Digital Photography Core Craft & Visual Composition",
        "domain": "creative_arts",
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
]
