const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    primaryNav.classList.toggle("is-open", !isOpen);
  });

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      primaryNav.classList.remove("is-open");
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      menuToggle.setAttribute("aria-expanded", "false");
      primaryNav.classList.remove("is-open");
      menuToggle.focus();
    }
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

const contactForm = document.querySelector("#contact-form");
if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const status = document.querySelector("#form-status");
    status.textContent = "Votre message est prêt. Pour activer son envoi, configurez l’adresse e-mail officielle de l’établissement.";
    status.classList.add("form-status-notice");
  });
}

const studentForm = document.querySelector("#student-form");
if (studentForm) {
  const storageKey = "isepat.students.v1";
  const seedVersionKey = "isepat.students.seed-version";
  const seedVersion = "2";
  const initialStudents = [
    { id: 1, first_name: "Awa", last_name: "Diop", email: "awa.diop@ecole.sn", classe: "L1", active: true },
    { id: 2, first_name: "Moussa", last_name: "Fall", email: "moussa.fall@ecole.sn", classe: "L2", active: true },
    { id: 3, first_name: "Fatou", last_name: "Ndiaye", email: "fatou.ndiaye@ecole.sn", classe: "L1", active: false },
    { id: 4, first_name: "Ibrahima", last_name: "Sow", email: "ibrahima.sow@ecole.sn", classe: "L3", active: true },
    { id: 5, first_name: "Mariama", last_name: "Ba", email: "mariama.ba@ecole.sn", classe: "L2", active: true },
    { id: 6, first_name: "Ousmane", last_name: "Cissé", email: "ousmane.cisse@ecole.sn", classe: "L3", active: true }
  ];
  const studentList = document.querySelector("#student-list");
  const studentCount = document.querySelector("#student-count");
  const studentCountLabel = document.querySelector("#student-count-label");
  const studentEmpty = document.querySelector("#student-empty");
  const noResults = document.querySelector("#student-no-results");
  const searchInput = document.querySelector("#student-search");
  const formPanel = document.querySelector("#student-form-panel");
  const formTitle = document.querySelector("#student-form-title");
  const saveButton = document.querySelector("#save-student");
  const addButton = document.querySelector("#add-student");
  const idInput = document.querySelector("#student-id");
  const status = document.querySelector("#directory-status");
  let students = [];
  let editingId = null;
  let storageReady = true;

  const isStudent = (value) => value
    && Number.isInteger(value.id)
    && value.id > 0
    && typeof value.first_name === "string"
    && typeof value.last_name === "string"
    && typeof value.email === "string"
    && typeof value.classe === "string"
    && typeof value.active === "boolean";

  const isLegacyStudent = (value) => value
    && typeof value.id === "string"
    && typeof value.name === "string"
    && typeof value.number === "string"
    && typeof value.email === "string"
    && typeof value.program === "string";

  const nextStudentId = () => students.reduce((highestId, student) =>
    Math.max(highestId, student.id), 0
  ) + 1;

  const announce = (message) => {
    status.textContent = message;
  };

  const loadStudents = () => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === null) {
        storageReady = true;
        return initialStudents.map((student) => ({ ...student }));
      }

      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) {
        throw new Error("Les données enregistrées ne sont pas valides.");
      }

      let migrated = false;
      let migrationId = parsed.reduce((highestId, student) =>
        isStudent(student) ? Math.max(highestId, student.id) : highestId, 0
      ) + 1;
      const loadedStudents = parsed.map((student) => {
        if (isStudent(student)) return student;
        if (!isLegacyStudent(student)) {
          throw new Error("Les données enregistrées ne sont pas valides.");
        }

        const [first_name, ...lastNameParts] = student.name.trim().split(/\s+/);
        migrated = true;
        return {
          id: migrationId++,
          first_name: first_name || student.name,
          last_name: lastNameParts.join(" "),
          email: student.email,
          classe: student.program,
          active: true
        };
      });

      if (localStorage.getItem(seedVersionKey) !== seedVersion) {
        const studentsById = new Map(loadedStudents.map((student) => [student.id, student]));
        initialStudents.forEach((student) => studentsById.set(student.id, { ...student }));
        const updatedStudents = [...studentsById.values()].sort((first, second) => first.id - second.id);
        localStorage.setItem(storageKey, JSON.stringify(updatedStudents));
        localStorage.setItem(seedVersionKey, seedVersion);
        storageReady = true;
        return updatedStudents;
      }

      if (migrated) localStorage.setItem(storageKey, JSON.stringify(loadedStudents));
      storageReady = true;
      return loadedStudents;
    } catch (error) {
      storageReady = false;
      announce(`Impossible de lire les données des étudiants : ${error.message}`);
      return [];
    }
  };

  const renderStudents = () => {
    const query = searchInput.value.trim().toLocaleLowerCase("fr");
    const visibleStudents = students.filter((student) =>
      [
        String(student.id),
        student.first_name,
        student.last_name,
        student.email,
        student.classe,
        student.active ? "actif" : "inactif"
      ]
        .some((value) => value.toLocaleLowerCase("fr").includes(query))
    );

    studentList.replaceChildren();
    visibleStudents.forEach((student) => {
      const row = document.createElement("tr");
      const idCell = document.createElement("td");
      const firstNameCell = document.createElement("td");
      const lastNameCell = document.createElement("td");
      const emailCell = document.createElement("td");
      const classeCell = document.createElement("td");
      const activeCell = document.createElement("td");
      const actionCell = document.createElement("td");
      const activeCheckbox = document.createElement("input");
      const editButton = document.createElement("button");

      idCell.textContent = String(student.id);
      firstNameCell.textContent = student.first_name;
      lastNameCell.textContent = student.last_name;
      emailCell.textContent = student.email;
      classeCell.textContent = student.classe;
      activeCheckbox.type = "checkbox";
      activeCheckbox.checked = student.active;
      activeCheckbox.disabled = true;
      activeCheckbox.setAttribute("aria-label", student.active ? "Actif" : "Inactif");
      activeCell.append(activeCheckbox);
      editButton.className = "student-edit";
      editButton.type = "button";
      editButton.dataset.studentId = String(student.id);
      editButton.textContent = "Modifier";
      editButton.setAttribute("aria-label", `Modifier ${student.first_name} ${student.last_name}`);
      actionCell.append(editButton);
      row.append(idCell, firstNameCell, lastNameCell, emailCell, classeCell, activeCell, actionCell);
      studentList.append(row);
    });

    studentCount.textContent = String(students.length);
    studentCountLabel.textContent = students.length > 1 ? "étudiants inscrits" : "étudiant inscrit";
    studentEmpty.hidden = students.length > 0;
    noResults.hidden = students.length === 0 || visibleStudents.length > 0;
  };

  const saveStudents = (nextStudents) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextStudents));
      localStorage.setItem(seedVersionKey, seedVersion);
      students = nextStudents;
      renderStudents();
      return true;
    } catch (error) {
      announce(`Impossible d’enregistrer les changements : ${error.message}`);
      return false;
    }
  };

  const closeForm = () => {
    studentForm.reset();
    editingId = null;
    idInput.value = "";
    formPanel.hidden = true;
    formTitle.textContent = "Ajouter un étudiant";
    saveButton.textContent = "Enregistrer l’étudiant";
  };

  students = loadStudents();
  renderStudents();
  addButton.disabled = !storageReady;

  addButton.addEventListener("click", () => {
    editingId = null;
    studentForm.reset();
    idInput.value = String(nextStudentId());
    document.querySelector("#student-active").checked = true;
    formTitle.textContent = "Ajouter un étudiant";
    saveButton.textContent = "Enregistrer l’étudiant";
    formPanel.hidden = false;
    document.querySelector("#student-first-name").focus();
  });

  document.querySelector("#cancel-student").addEventListener("click", closeForm);
  document.querySelector("#cancel-student-secondary").addEventListener("click", closeForm);
  searchInput.addEventListener("input", renderStudents);

  studentList.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-student-id]");
    if (!editButton) return;

    const student = students.find((item) => String(item.id) === editButton.dataset.studentId);
    if (!student) return;

    editingId = student.id;
    idInput.value = String(student.id);
    document.querySelector("#student-first-name").value = student.first_name;
    document.querySelector("#student-last-name").value = student.last_name;
    document.querySelector("#student-email").value = student.email;
    document.querySelector("#student-classe").value = student.classe;
    document.querySelector("#student-active").checked = student.active;
    formTitle.textContent = "Modifier un étudiant";
    saveButton.textContent = "Enregistrer les modifications";
    formPanel.hidden = false;
    document.querySelector("#student-first-name").focus();
    formPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  studentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!studentForm.reportValidity()) return;

    const formData = new FormData(studentForm);
    const student = {
      id: editingId === null ? nextStudentId() : editingId,
      first_name: formData.get("first_name").trim(),
      last_name: formData.get("last_name").trim(),
      email: formData.get("email").trim(),
      classe: formData.get("classe").trim(),
      active: document.querySelector("#student-active").checked
    };

    const nextStudents = editingId
      ? students.map((item) => item.id === editingId ? student : item)
      : [...students, student];

    if (saveStudents(nextStudents)) {
      announce(editingId ? "Les informations de l’étudiant ont été mises à jour." : "L’étudiant a été ajouté à la liste.");
      closeForm();
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== storageKey) return;
    students = loadStudents();
    addButton.disabled = !storageReady;
    renderStudents();
  });
}
