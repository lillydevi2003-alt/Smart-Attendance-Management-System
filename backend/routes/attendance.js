const router = require('express').Router();
const { Attendance, Student, Subject, Class } = require('../models');
const { authenticate } = require('../middleware/auth');

// POST mark attendance (bulk per period)
router.post('/', authenticate, async (req, res) => {
  const records = Array.isArray(req.body) ? req.body : [req.body];
  if (records.length === 0) {
    return res.status(201).json({ message: '0 records saved' });
  }

  try {
    const ops = records.map(r => ({
      updateOne: {
        filter: {
          student_id: r.student_id,
          subject_id: r.subject_id,
          date: r.date,
          period: parseInt(r.period)
        },
        update: {
          $set: {
            status: r.status,
            marked_by: req.user.id,
            marked_at: new Date()
          }
        },
        upsert: true
      }
    }));

    await Attendance.bulkWrite(ops);
    res.status(201).json({ message: `${records.length} record(s) saved`, date: records[0]?.date });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET attendance by date + subject + period
router.get('/', authenticate, async (req, res) => {
  const { date, subject_id, period, class_id } = req.query;
  try {
    const filter = {};
    if (date) filter.date = date;
    if (subject_id) filter.subject_id = subject_id;
    if (period) filter.period = parseInt(period);
    if (class_id) {
      const students = await Student.find({ class_id, is_active: 1 });
      const studentIds = students.map(s => s._id);
      filter.student_id = { $in: studentIds };
    }

    const attendanceList = await Attendance.find(filter)
      .populate('student_id')
      .populate('subject_id')
      .populate('marked_by');

    const formatted = attendanceList
      .filter(a => a.student_id && a.subject_id)
      .map(a => ({
        id: a._id,
        student_id: a.student_id._id,
        subject_id: a.subject_id._id,
        date: a.date,
        period: a.period,
        status: a.status,
        marked_by: a.marked_by?._id,
        marked_at: a.marked_at,
        reg_no: a.student_id.reg_no,
        student_name: a.student_id.name,
        class_id: a.student_id.class_id,
        subject_name: a.subject_id.name,
        subject_code: a.subject_id.code,
        marked_by_name: a.marked_by?.full_name || ''
      }))
      .sort((x, y) => {
        if (x.period !== y.period) return x.period - y.period;
        return x.reg_no.localeCompare(y.reg_no);
      });

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET absent report — students absent with reg_no and periods
router.get('/absent-report', authenticate, async (req, res) => {
  const { date, class_id, subject_id } = req.query;
  try {
    const filter = { status: 'absent' };
    if (date) filter.date = date;
    if (subject_id) filter.subject_id = subject_id;
    if (class_id) {
      const students = await Student.find({ class_id });
      const studentIds = students.map(s => s._id);
      filter.student_id = { $in: studentIds };
    }

    const records = await Attendance.find(filter)
      .populate({
        path: 'student_id',
        populate: { path: 'class_id' }
      })
      .populate('subject_id');

    const groups = {};
    for (const r of records) {
      if (!r.student_id || !r.subject_id) continue;
      const key = `${r.student_id._id}_${r.subject_id._id}`;
      if (!groups[key]) {
        groups[key] = {
          reg_no: r.student_id.reg_no,
          student_name: r.student_id.name,
          class_id: r.student_id.class_id?._id,
          class_name: r.student_id.class_id?.name || '',
          subject_name: r.subject_id.name,
          subject_code: r.subject_id.code,
          periods: [],
          absent_count: 0
        };
      }
      groups[key].periods.push(r.period);
      groups[key].absent_count += 1;
    }

    const formatted = Object.values(groups).map(g => {
      g.periods.sort((x, y) => x - y);
      g.periods = g.periods.join(',');
      return g;
    });

    formatted.sort((x, y) => x.reg_no.localeCompare(y.reg_no));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET daily summary per student (all periods)
router.get('/daily-summary', authenticate, async (req, res) => {
  const { date, class_id } = req.query;
  if (!date) return res.status(400).json({ error: 'date required' });

  try {
    const studentFilter = { is_active: 1 };
    if (class_id) studentFilter.class_id = class_id;

    const students = await Student.find(studentFilter)
      .populate('class_id')
      .sort({ reg_no: 1 });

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

    const result = students.map(s => {
      const sid = s._id.toString();
      const records = attendanceByStudent[sid] || [];

      let present_periods = 0;
      let absent_periods = 0;
      let late_periods = 0;
      let od_periods = 0;
      const absent_period_list = [];
      const absent_subjects = [];

      for (const r of records) {
        if (r.status === 'present') present_periods++;
        else if (r.status === 'absent') {
          absent_periods++;
          absent_period_list.push(r.period);
          if (r.subject_id?.code) {
            absent_subjects.push(r.subject_id.code);
          }
        }
        else if (r.status === 'late') late_periods++;
        else if (r.status === 'od') od_periods++;
      }

      absent_period_list.sort((x, y) => x - y);

      return {
        reg_no: s.reg_no,
        student_name: s.name,
        class_name: s.class_id?.name || '',
        present_periods,
        absent_periods,
        late_periods,
        od_periods,
        total_periods: records.length,
        absent_period_list: absent_period_list.length > 0 ? absent_period_list.join(',') : null,
        absent_subjects: absent_subjects.length > 0 ? absent_subjects.join(',') : null
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET overall student attendance percentage
router.get('/summary', authenticate, async (req, res) => {
  const { class_id, subject_id, from_date, to_date } = req.query;
  try {
    const studentFilter = { is_active: 1 };
    if (class_id) studentFilter.class_id = class_id;
    const students = await Student.find(studentFilter).populate('class_id');

    const subjectFilter = {};
    if (subject_id) {
      subjectFilter._id = subject_id;
    } else if (class_id) {
      subjectFilter.class_id = class_id;
    }
    const subjects = await Subject.find(subjectFilter);

    const studentIds = students.map(s => s._id);

    const attendanceFilter = {
      student_id: { $in: studentIds },
      subject_id: { $in: subjects.map(sub => sub._id) }
    };
    if (from_date || to_date) {
      attendanceFilter.date = {};
      if (from_date) attendanceFilter.date.$gte = from_date;
      if (to_date) attendanceFilter.date.$lte = to_date;
    }

    const attendanceList = await Attendance.find(attendanceFilter);

    const attendanceMap = {};
    for (const a of attendanceList) {
      const key = `${a.student_id.toString()}_${a.subject_id.toString()}`;
      if (!attendanceMap[key]) {
        attendanceMap[key] = [];
      }
      attendanceMap[key].push(a);
    }

    const result = [];
    for (const s of students) {
      const classSubjects = subjects.filter(sub => sub.class_id.toString() === s.class_id?._id.toString());

      for (const sub of classSubjects) {
        const key = `${s._id.toString()}_${sub._id.toString()}`;
        const records = attendanceMap[key] || [];

        let present = 0;
        let absent = 0;
        let late = 0;
        let od = 0;

        for (const r of records) {
          if (r.status === 'present') present++;
          else if (r.status === 'absent') absent++;
          else if (r.status === 'late') late++;
          else if (r.status === 'od') od++;
        }

        const total = records.length;
        const attended = present + late + od;
        const percentage = total > 0 ? Math.round((attended / total) * 100 * 10) / 10 : null;

        result.push({
          reg_no: s.reg_no,
          student_name: s.name,
          subject_name: sub.name,
          code: sub.code,
          total,
          present,
          absent,
          late,
          od,
          percentage
        });
      }
    }

    result.sort((x, y) => {
      if (x.reg_no !== y.reg_no) return x.reg_no.localeCompare(y.reg_no);
      return x.subject_name.localeCompare(y.subject_name);
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET distinct months with attendance data
router.get('/months', authenticate, async (req, res) => {
  try {
    const dates = await Attendance.distinct('date');
    const monthsSet = new Set();
    for (const d of dates) {
      if (d && d.length >= 7) {
        monthsSet.add(d.substring(0, 7));
      }
    }
    const sortedMonths = Array.from(monthsSet).sort().reverse();
    res.json(sortedMonths.map(m => ({ month: m })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET monthly attendance summary per student for a class
router.get('/monthly-class-summary', authenticate, async (req, res) => {
  const { class_id, month } = req.query;
  if (!class_id || !month) return res.status(400).json({ error: 'class_id and month required' });

  try {
    const students = await Student.find({ class_id, is_active: 1 }).sort({ reg_no: 1 });
    const studentIds = students.map(s => s._id);

    const attendanceList = await Attendance.find({
      student_id: { $in: studentIds },
      date: { $regex: new RegExp('^' + month) }
    });

    const attendanceMap = {};
    for (const a of attendanceList) {
      const sid = a.student_id.toString();
      if (!attendanceMap[sid]) {
        attendanceMap[sid] = [];
      }
      attendanceMap[sid].push(a);
    }

    const result = students.map(s => {
      const sid = s._id.toString();
      const records = attendanceMap[sid] || [];

      let present = 0;
      let absent = 0;
      for (const r of records) {
        if (['present', 'late', 'od'].includes(r.status)) {
          present++;
        } else if (r.status === 'absent') {
          absent++;
        }
      }

      return {
        reg_no: s.reg_no,
        student_name: s.name,
        total: records.length,
        present,
        absent
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
