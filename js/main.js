/* ==========================================
   نظام إدارة النتائج
   تنفيذ: عبد الله خالد
   ========================================== */

/* ---------- الخطوة 2: الكلاس مع الكبسلة (حارس الأمان) ---------- */
class Student {
  #name;
  #grade1;
  #grade2;
  #grade3;
  #attendance;

  constructor(name, grade1, grade2, grade3, attendance) {
    // الإسناد يمر عبر الـ setters فيتم التحقق تلقائياً
    this.name = name;
    this.grade1 = grade1;
    this.grade2 = grade2;
    this.grade3 = grade3;
    this.attendance = attendance;
  }

  /* دالة مساعدة خاصة: تتحقق أن القيمة رقم بين 0 و 100 */
  static #validatePercent(value, label) {
    if (value === null || value === undefined || String(value).trim() === "") {
      throw new Error(`حقل "${label}" مطلوب ولا يمكن تركه فارغاً.`);
    }
    const num = Number(value);
    if (Number.isNaN(num)) {
      throw new Error(`حقل "${label}" يجب أن يكون رقماً.`);
    }
    if (num < 0 || num > 100) {
      throw new Error(`حقل "${label}" يجب أن يكون بين 0 و 100.`);
    }
    return num;
  }

  get name() { return this.#name; }
  set name(value) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error("اسم الطالب مطلوب ولا يمكن تركه فارغاً.");
    }
    this.#name = value.trim();
  }

  get grade1() { return this.#grade1; }
  set grade1(value) { this.#grade1 = Student.#validatePercent(value, "درجة المادة الأولى"); }

  get grade2() { return this.#grade2; }
  set grade2(value) { this.#grade2 = Student.#validatePercent(value, "درجة المادة الثانية"); }

  get grade3() { return this.#grade3; }
  set grade3(value) { this.#grade3 = Student.#validatePercent(value, "درجة المادة الثالثة"); }

  get attendance() { return this.#attendance; }
  set attendance(value) { this.#attendance = Student.#validatePercent(value, "نسبة الحضور"); }

  /* متوسط الدرجات الثلاث */
  get average() {
    return (this.#grade1 + this.#grade2 + this.#grade3) / 3;
  }

  /* الحالة الدراسية حسب المتوسط */
  get status() {
    if (this.average >= 50) return "pass";
    if (this.average >= 40) return "struggling";
    return "fail";
  }

  /* تحويل الكائن لبيانات عادية (للحفظ في المتصفح) لأن الحقول الخاصة لا تُحفظ تلقائياً */
  toJSON() {
    return {
      name: this.#name,
      grade1: this.#grade1,
      grade2: this.#grade2,
      grade3: this.#grade3,
      attendance: this.#attendance,
    };
  }
}

/* ---------- الإعدادات ---------- */
const STORAGE_KEY = "results-system-students";
const PASS_MARK = 50;
const STRUGGLING_MIN = 40;
const GRACE_MARKS = 5;
const LOW_ATTENDANCE = 75;

const STATUS_LABELS = {
  pass: "ناجح",
  struggling: "متعثر",
  fail: "راسب",
};

/* ---------- الخطوة 3: الإمساك بعناصر الشاشة ---------- */
const studentsList = []; // سلة حفظ الطلاب

const nameInput = document.getElementById("studentName");
const grade1Input = document.getElementById("grade1");
const grade2Input = document.getElementById("grade2");
const grade3Input = document.getElementById("grade3");
const attendanceInput = document.getElementById("attendance");

const addBtn = document.getElementById("addBtn");
const mercyBtn = document.getElementById("mercyBtn");
const clearBtn = document.getElementById("clearBtn");

const errorBox = document.getElementById("errorBox");
const successBox = document.getElementById("successBox");
const studentsBox = document.getElementById("studentsBox");
const reportBox = document.getElementById("reportBox");

const statCount = document.getElementById("statCount");
const statAverage = document.getElementById("statAverage");
const statStruggling = document.getElementById("statStruggling");

/* ---------- دوال مساعدة ---------- */

/* حماية من إدخال أكواد HTML داخل الاسم */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showError(message) {
  successBox.textContent = "";
  errorBox.textContent = message;
}

function showSuccess(message) {
  errorBox.textContent = "";
  successBox.textContent = message;
}

function clearMessages() {
  errorBox.textContent = "";
  successBox.textContent = "";
}

function clearInputs() {
  [nameInput, grade1Input, grade2Input, grade3Input, attendanceInput].forEach(
    (input) => (input.value = "")
  );
  nameInput.focus();
}

function resetReport() {
  reportBox.innerHTML = `<p class="empty-state">اضغط على «تفعيل لجنة الرأفة» لعرض التقرير.</p>`;
}

/* ---------- الحفظ والاسترجاع (LocalStorage) ---------- */
function saveStudents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(studentsList));
  } catch (error) {
    // الحفظ ميزة إضافية؛ لو فشل لا نوقف التطبيق
  }
}

function loadStudents() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    saved.forEach((item) => {
      try {
        studentsList.push(
          new Student(item.name, item.grade1, item.grade2, item.grade3, item.attendance)
        );
      } catch (error) {
        // تجاهل أي سجل تالف
      }
    });
  } catch (error) {
    // بيانات محفوظة غير صالحة: نبدأ بقائمة فارغة
  }
}

/* ---------- العرض ---------- */
function renderStats() {
  const count = studentsList.length;
  const struggling = studentsList.filter((s) => s.status === "struggling").length;
  const classAverage = count > 0
    ? studentsList.reduce((sum, s) => sum + s.average, 0) / count
    : null;

  statCount.textContent = count;
  statAverage.textContent = classAverage === null ? "—" : classAverage.toFixed(1);
  statStruggling.textContent = struggling;
}

function renderStudents() {
  if (studentsList.length === 0) {
    studentsBox.innerHTML = `<p class="empty-state">لم تتم إضافة أي طالب بعد. ابدأ بإدخال البيانات من النموذج.</p>`;
    return;
  }

  const rows = studentsList
    .map(
      (s, index) => `
        <tr>
          <td>${index + 1}</td>
          <td class="fw-semibold">${escapeHtml(s.name)}</td>
          <td>${s.average.toFixed(1)}</td>
          <td class="${s.attendance < LOW_ATTENDANCE ? "low-attendance" : ""}">${s.attendance}%</td>
          <td><span class="status-badge status-${s.status}">${STATUS_LABELS[s.status]}</span></td>
          <td><button class="btn btn-sm btn-outline-danger" data-index="${index}" aria-label="حذف ${escapeHtml(s.name)}">حذف</button></td>
        </tr>`
    )
    .join("");

  studentsBox.innerHTML = `
    <table class="table table-hover students-table">
      <thead>
        <tr><th>#</th><th>الاسم</th><th>المتوسط</th><th>الحضور</th><th>الحالة</th><th></th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function refreshScreen() {
  renderStudents();
  renderStats();
}

/* ---------- زر إضافة طالب ---------- */
addBtn.onclick = function () {
  try {
    const student = new Student(
      nameInput.value,
      grade1Input.value,
      grade2Input.value,
      grade3Input.value,
      attendanceInput.value
    );

    studentsList.push(student);
    saveStudents();
    refreshScreen();
    clearInputs();
    showSuccess(`تمت إضافة الطالب: ${student.name}`);
  } catch (error) {
    // عرض الخطأ على الشاشة وليس في الكونسول
    showError(error.message);
  }
};

/* ضغط Enter داخل أي حقل يضيف الطالب */
[nameInput, grade1Input, grade2Input, grade3Input, attendanceInput].forEach((input) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") addBtn.click();
  });
});

/* حذف طالب واحد (باستخدام تفويض الأحداث على الجدول) */
studentsBox.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-index]");
  if (!button) return;

  studentsList.splice(Number(button.dataset.index), 1);
  saveStudents();
  clearMessages();
  refreshScreen();
  resetReport(); // التقرير القديم لم يعد صحيحاً
});

/* مسح الكل */
clearBtn.onclick = function () {
  if (studentsList.length === 0) return;
  if (!confirm("هل تريد حذف كل الطلاب؟")) return;

  studentsList.length = 0;
  saveStudents();
  clearMessages();
  refreshScreen();
  resetReport();
};

/* ---------- الخطوة 4: لجنة الرأفة ---------- */
mercyBtn.onclick = function () {
  clearMessages();

  // Filter: الطلاب المتعثرون (متوسطهم من 40 حتى أقل من 50)
  const strugglingStudents = studentsList.filter(
    (s) => s.average >= STRUGGLING_MIN && s.average < PASS_MARK
  );

  // Map: إضافة 5 درجات رأفة لكل متوسط
  const adjusted = strugglingStudents.map((s) => ({
    name: s.name,
    oldAverage: s.average,
    newAverage: s.average + GRACE_MARKS,
  }));

  // Reduce: مجموع المتوسطات الجديدة
  const total = adjusted.reduce((sum, s) => sum + s.newAverage, 0);

  // منع القسمة على صفر
  const overallAverage = adjusted.length > 0 ? total / adjusted.length : 0;

  // الطباعة باستخدام Template Literals
  if (adjusted.length === 0) {
    reportBox.innerHTML = `
      <p class="empty-state">لا يوجد طلاب متعثرون يستحقون الرأفة حالياً.</p>`;
    return;
  }

  reportBox.innerHTML = `
    <p class="report-title">عدد الطلاب المتعثرين: ${adjusted.length}</p>
    <ul class="report-list">
      ${adjusted
        .map(
          (s) => `
        <li>
          <span>${escapeHtml(s.name)}</span>
          <span>${s.oldAverage.toFixed(1)} ← <strong>${s.newAverage.toFixed(1)}</strong></span>
        </li>`
        )
        .join("")}
    </ul>
    <div class="report-total">المتوسط العام بعد الرأفة: ${overallAverage.toFixed(2)}</div>`;
};

/* ---------- تشغيل التطبيق ---------- */
loadStudents();
refreshScreen();
resetReport();
