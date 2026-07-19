const router = require('express').Router();
const PDFDocument = require('pdfkit');
const { Class, Student, Attendance, Subject } = require('../models');
const { authenticate } = require('../middleware/auth');

// GET /api/reports/daily-pdf?date=&class_id=
router.get('/daily-pdf', authenticate, async (req, res) => {
  const { date, class_id } = req.query;
  if (!date) return res.status(400).json({ error: 'date required' });

  try {
    const classInfo = class_id
      ? await Class.findById(class_id).populate('department_id')
      : null;

    const studentFilter = { is_active: 1 };
    if (class_id) studentFilter.class_id = class_id;

    const students = await Student.find(studentFilter).sort({ reg_no: 1 });
    const studentIds = students.map(s => s._id);

    const attendanceList = await Attendance.find({
      student_id: { $in: studentIds },
      date: date
    }).populate('subject_id');

    const attendanceByStudent = {};
    for (const a of attendanceList) {
      const sid = a.student_id.toString();
      if (!attendanceByStudent[sid]) {
        attendanceByStudent[sid] = [];
      }
      attendanceByStudent[sid].push(a);
    }

    const summary = students.map(s => {
      const sid = s._id.toString();
      const records = attendanceByStudent[sid] || [];

      let present_periods = 0;
      let absent_periods = 0;
      let late_periods = 0;
      let od_periods = 0;
      const absent_periods_arr = [];

      for (const r of records) {
        if (r.status === 'present') present_periods++;
        else if (r.status === 'absent') {
          absent_periods++;
          absent_periods_arr.push('P' + r.period);
        }
        else if (r.status === 'late') late_periods++;
        else if (r.status === 'od') od_periods++;
      }

      absent_periods_arr.sort();

      return {
        reg_no: s.reg_no,
        student_name: s.name,
        present_periods,
        absent_periods,
        late_periods,
        od_periods,
        total_periods: records.length,
        absent_period_list: absent_periods_arr.length > 0 ? absent_periods_arr.join(',') : null
      };
    });

    const absentFilter = { date, status: 'absent' };
    if (class_id) {
      absentFilter.student_id = { $in: studentIds };
    }

    const absentRecords = await Attendance.find(absentFilter)
      .populate('student_id')
      .populate('subject_id');

    const absentGroups = {};
    for (const ar of absentRecords) {
      if (!ar.student_id || !ar.subject_id) continue;
      const key = `${ar.student_id._id}_${ar.subject_id._id}`;
      if (!absentGroups[key]) {
        absentGroups[key] = {
          reg_no: ar.student_id.reg_no,
          name: ar.student_id.name,
          subject_code: ar.subject_id.code,
          periods: []
        };
      }
      absentGroups[key].periods.push(ar.period);
    }

    const absent = Object.values(absentGroups).map(g => {
      g.periods.sort((x, y) => x - y);
      g.periods = g.periods.join(',');
      return g;
    });

    absent.sort((x, y) => x.reg_no.localeCompare(y.reg_no));

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=attendance-${date}.pdf`);
    doc.pipe(res);

    // Header
    doc.rect(0, 0, doc.page.width, 80).fill('#1a3a5c');
    doc.fillColor('#ffffff').fontSize(20).font('Helvetica-Bold').text('COLLEGE ATTENDANCE MANAGEMENT SYSTEM', 40, 18, { align: 'center' });
    doc.fontSize(11).font('Helvetica').text('Daily Attendance Report', 40, 44, { align: 'center' });
    doc.fillColor('#a0c4e8').fontSize(9).text(`Generated on: ${new Date().toLocaleString('en-IN')}`, 40, 60, { align: 'center' });

    doc.moveDown(3);

    // Meta info
    doc.fillColor('#1a3a5c').fontSize(11).font('Helvetica-Bold').text('Report Details', 40, 95);
    doc.moveTo(40, 110).lineTo(555, 110).strokeColor('#c8d8e8').lineWidth(0.5).stroke();

    doc.fillColor('#444').fontSize(10).font('Helvetica');
    doc.text(`Date:`, 40, 118).font('Helvetica-Bold').text(new Date(date).toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' }), 120, 118);
    if (classInfo) {
      const deptName = classInfo.department_id?.name || '';
      doc.font('Helvetica').text(`Class:`, 40, 132).font('Helvetica-Bold').text(`${classInfo.name} — ${deptName}`, 120, 132);
    }
    doc.font('Helvetica').text(`Total Students:`, 40, 146).font('Helvetica-Bold').text(`${summary.length}`, 160, 146);
    const absentCount = summary.filter(s => s.absent_periods > 0).length;
    doc.font('Helvetica').text(`Students Absent:`, 220, 146).font('Helvetica-Bold').fillColor('#c0392b').text(`${absentCount}`, 340, 146);

    // Attendance Table
    doc.fillColor('#1a3a5c').fontSize(11).font('Helvetica-Bold').text('Attendance Summary', 40, 175);
    doc.moveTo(40, 190).lineTo(555, 190).strokeColor('#c8d8e8').lineWidth(0.5).stroke();

    // Table header
    const cols = [40, 115, 295, 360, 410, 460, 510];
    const heads = ['Reg. No', 'Student Name', 'Present', 'Absent', 'Late', 'OD', 'Status'];
    doc.rect(40, 195, 515, 20).fill('#e8f0f8');
    heads.forEach((h, i) => {
      doc.fillColor('#1a3a5c').fontSize(8).font('Helvetica-Bold').text(h, cols[i]+2, 200, { width: (cols[i+1]||560)-cols[i]-4 });
    });

    let y = 215;
    summary.forEach((row, idx) => {
      if (y > 730) { doc.addPage(); y = 40; }
      const bg = idx % 2 === 0 ? '#ffffff' : '#f5f9ff';
      doc.rect(40, y, 515, 18).fill(bg);
      const isAbsent = row.absent_periods > 0;
      doc.fillColor(isAbsent ? '#c0392b' : '#2c3e50').fontSize(8).font(isAbsent ? 'Helvetica-Bold' : 'Helvetica');
      doc.text(row.reg_no, cols[0]+2, y+5, { width: 70 });
      doc.fillColor('#2c3e50').font('Helvetica').text(row.student_name, cols[1]+2, y+5, { width: 175 });
      doc.fillColor('#27ae60').text(String(row.present_periods||0), cols[2]+2, y+5, { width: 55 });
      doc.fillColor(isAbsent ? '#c0392b' : '#2c3e50').font(isAbsent ? 'Helvetica-Bold' : 'Helvetica').text(String(row.absent_periods||0), cols[3]+2, y+5, { width: 45 });
      doc.fillColor('#e67e22').font('Helvetica').text(String(row.late_periods||0), cols[4]+2, y+5, { width: 45 });
      doc.fillColor('#8e44ad').text(String(row.od_periods||0), cols[5]+2, y+5, { width: 45 });
      const status = row.absent_periods > 0 ? 'ABSENT' : 'PRESENT';
      doc.rect(cols[6], y+3, 42, 13).fill(isAbsent ? '#fde8e8' : '#e8f8ee');
      doc.fillColor(isAbsent ? '#c0392b' : '#27ae60').fontSize(7).font('Helvetica-Bold').text(status, cols[6]+2, y+6, { width: 38, align: 'center' });
      y += 18;
    });

    // Absent students detail
    if (absent.length > 0) {
      if (y > 660) { doc.addPage(); y = 40; }
      y += 16;
      doc.fillColor('#c0392b').fontSize(11).font('Helvetica-Bold').text('Absent Students — Period-wise Detail', 40, y);
      y += 15;
      doc.moveTo(40, y).lineTo(555, y).strokeColor('#fbb').lineWidth(0.5).stroke();
      y += 8;

      // Group by student
      const byStudent = {};
      absent.forEach(row => {
        if (!byStudent[row.reg_no]) byStudent[row.reg_no] = { name: row.name, subjects: [] };
        const sortedPeriods = row.periods ? row.periods.split(',').map(Number).sort((x, y) => x - y).join(', ') : '';
        byStudent[row.reg_no].subjects.push(`${row.subject_code} (Period ${sortedPeriods})`);
      });

      Object.entries(byStudent).forEach(([reg, info]) => {
        if (y > 750) { doc.addPage(); y = 40; }
        doc.rect(40, y, 515, 18).fill('#fff5f5');
        doc.fillColor('#c0392b').fontSize(8).font('Helvetica-Bold').text(reg, 42, y+5, { width: 75 });
        doc.fillColor('#2c3e50').font('Helvetica').text(info.name, 122, y+5, { width: 160 });
        doc.fillColor('#c0392b').font('Helvetica-Bold').text(info.subjects.join('  |  '), 286, y+5, { width: 265 });
        y += 18;
      });
    }

    // Footer
    doc.rect(0, doc.page.height - 35, doc.page.width, 35).fill('#1a3a5c');
    doc.fillColor('#a0c4e8').fontSize(8).font('Helvetica').text('CONFIDENTIAL — For Internal Use Only', 40, doc.page.height - 22, { align: 'center' });

    doc.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
