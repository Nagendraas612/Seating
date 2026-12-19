// HTTP only. Rules live in invigilator.service.js.
const express = require("express");
const repo = require("./invigilator.repository");
const service = require("./invigilator.service");
const { requireFields } = require("./invigilator.validation");
const { writeDutyPdf } = require("./invigilator.pdf");

const router = express.Router();

function handle(fn) {
  return async (req, res) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  };
}

router.get("/api/invigilators/exams", handle(() => repo.listExams()));
router.get("/api/invigilators/faculty", handle(() => repo.listFaculty()));
router.get("/api/invigilators/windows/:examId", handle((req) => service.windowState(req.params.examId)));

router.post("/api/invigilators/windows", handle((req) => {
  requireFields(req.body, ["examId", "minutes"]);
  return service.openWindow(req.body.examId, req.body.minutes, req.body.neededCount);
}));

router.post("/api/invigilators/windows/:examId/close", handle((req) => service.closeWindow(req.params.examId)));

router.post("/api/invigilators/bookings", handle((req) => {
  requireFields(req.body, ["examId", "facultyId"]);
  return service.book(req.body.examId, req.body.facultyId, req.body.preferredSession);
}));

router.delete("/api/invigilators/bookings", handle((req) => {
  requireFields(req.body, ["examId", "facultyId"]);
  return service.cancelBooking(req.body.examId, req.body.facultyId);
}));

router.post("/api/invigilators/fill/preview", handle((req) => {
  requireFields(req.body, ["examId"]);
  return service.fillPreview(req.body.examId);
}));

router.post("/api/invigilators/fill/confirm", handle((req) => {
  requireFields(req.body, ["examId"]);
  return service.fillConfirmAndAssign(req.body.examId, req.body.facultyIds || []);
}));

router.post("/api/invigilators/swap", handle((req) => {
  requireFields(req.body, ["examId", "roomA", "roomB"]);
  return service.swap(req.body.examId, req.body.roomA, req.body.roomB, req.body.reason);
}));

router.post("/api/invigilators/replace", handle((req) => {
  requireFields(req.body, ["examId", "roomNumber", "facultyId"]);
  return service.replace(req.body.examId, req.body.roomNumber, req.body.facultyId, req.body.reason);
}));

router.get("/api/invigilators/duty/:examId/pdf", async (req, res) => {
  try {
    const exams = await repo.listExams();
    const exam = exams.find((e) => e.exam_id === req.params.examId);
    if (!exam) return res.status(404).json({ error: "Exam not found." });
    const state = await service.windowState(req.params.examId);
    writeDutyPdf(res, exam, state.duty);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
