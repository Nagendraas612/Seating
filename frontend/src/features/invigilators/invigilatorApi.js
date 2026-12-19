import { apiJson, jsonOptions } from "../../api.js";

export const invigilatorApi = {
  exams: () => apiJson("/api/invigilators/exams"),
  faculty: () => apiJson("/api/invigilators/faculty"),
  state: (examId) => apiJson(`/api/invigilators/windows/${examId}`),
  open: (examId, minutes, neededCount) =>
    apiJson("/api/invigilators/windows", jsonOptions("POST", { examId, minutes, neededCount })),
  close: (examId) => apiJson(`/api/invigilators/windows/${examId}/close`, jsonOptions("POST", {})),
  book: (examId, facultyId, preferredSession) => apiJson("/api/invigilators/bookings", jsonOptions("POST", { examId, facultyId, preferredSession })),
  cancel: (examId, facultyId) => apiJson("/api/invigilators/bookings", jsonOptions("DELETE", { examId, facultyId })),
  preview: (examId) => apiJson("/api/invigilators/fill/preview", jsonOptions("POST", { examId })),
  confirm: (examId, facultyIds) => apiJson("/api/invigilators/fill/confirm", jsonOptions("POST", { examId, facultyIds })),
  swap: (examId, roomA, roomB) => apiJson("/api/invigilators/swap", jsonOptions("POST", { examId, roomA, roomB })),
  replace: (examId, roomNumber, facultyId) =>
    apiJson("/api/invigilators/replace", jsonOptions("POST", { examId, roomNumber, facultyId })),
};
