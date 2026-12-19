const PDFDocument = require("pdfkit");

function writeDutyPdf(res, exam, duty) {
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'inline; filename="invigilator-duty.pdf"');
  doc.pipe(res);
  doc.font("Helvetica-Bold").fontSize(16).text("Invigilator Duty List", { align: "center" });
  doc.moveDown(0.5);
  doc.font("Helvetica").fontSize(11).text(
    `${exam.exam_name || "Exam"} | ${exam.exam_date ? String(exam.exam_date).slice(0, 10) : ""} | ${exam.session || ""}`,
    { align: "center" }
  );
  doc.moveDown(1);
  let y = doc.y;
  doc.font("Helvetica-Bold").fontSize(10);
  doc.text("Room", 50, y, { width: 80 });
  doc.text("Invigilator", 130, y, { width: 220 });
  doc.text("Phone", 350, y, { width: 110 });
  doc.text("Source", 460, y, { width: 90 });
  y += 18;
  doc.moveTo(50, y).lineTo(550, y).stroke();
  y += 6;
  doc.font("Helvetica").fontSize(10);
  for (const row of duty) {
    if (y > 720) { doc.addPage(); y = 50; }
    doc.text(row.room_number, 50, y, { width: 80 });
    doc.text(row.faculty_name || "UNASSIGNED", 130, y, { width: 220 });
    doc.text(row.phone_number || "-", 350, y, { width: 110 });
    doc.text(row.source || "-", 460, y, { width: 90 });
    y += 20;
  }
  doc.end();
}

module.exports = { writeDutyPdf };
