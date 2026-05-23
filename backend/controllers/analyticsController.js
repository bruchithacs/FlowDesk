const FocusSession = require('../models/FocusSession');
const Task = require('../models/Task');

const getAnalyticsData = async (req, res) => {
  try {
    // 1. Verify middleware executed and attached req.user
    if (!req.user) {
      return res.status(401).json({ message: "Authorization denied. No user data found." });
    }

    // 2. Extract user ID by covering all standard nested payload variations safely
    let userId = null;
    if (req.user.user && req.user.user.id) {
      userId = req.user.user.id;
    } else if (req.user.user && req.user.user._id) {
      userId = req.user.user._id;
    } else {
      userId = req.user.id || req.user._id;
    }

    if (!userId) {
      console.error("❌ Analytics Controller: Could not parse userId from token payload:", req.user);
      return res.status(400).json({ message: "Invalid user token configuration profile structure." });
    }

    // FIXED: Changed from userId to user to match your Task & FocusSession schema paths
    const queryFilter = { user: userId };

    // 3. Fetch specific datasets for this authenticated user profile
    const sessions = await FocusSession.find(queryFilter).sort({ date: 1 }) || []; // Sorted by 'date' schema key
    const tasks = await Task.find(queryFilter) || [];

    const dayMap = {};
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    
    // Build a 7-day structure for your weekly progress charts
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dayLabel = daysOfWeek[d.getDay()];
      dayMap[dayLabel] = { day: dayLabel, tasks: 0, focus: 0 };
    }

    let totalTasks = 0;
    let totalFocusSeconds = 0;

    // Map completed tasks to their respective days
    tasks.forEach(t => {
      // FIXED: Swapped out non-existent t.status filter for the real schema boolean 't.done'
      if (t && t.done === true) {
        const targetDate = t.createdAt || now;
        const dayLabel = daysOfWeek[new Date(targetDate).getDay()];
        if (dayMap[dayLabel]) {
          dayMap[dayLabel].tasks += 1;
        }
        totalTasks += 1;
      }
    });

    // Map focus sessions to their respective days
    sessions.forEach(s => {
      // FIXED: Updated checking logic from s.createdAt/s.durationSeconds to match your schema keys (s.date/s.duration)
      if (s && s.date) {
        const dayLabel = daysOfWeek[new Date(s.date).getDay()];
        if (dayMap[dayLabel]) {
          dayMap[dayLabel].focus += s.duration || 0;
        }
        totalFocusSeconds += s.duration || 0;
      }
    });

    const bars = Object.values(dayMap).reverse();

    let bestDay = '-';
    let maxFocus = 0;
    bars.forEach(b => {
      if (b.focus > maxFocus) {
        maxFocus = b.focus;
        bestDay = b.day;
      }
    });

    // FIXED: Segmented total calculations using Task schema schema traits (done, archived)
    const totalCount = tasks.length; 
    const completedTasks = tasks.filter(t => t && t.done === true).length;
    const pendingTasks = tasks.filter(t => t && t.done === false && t.archived === false).length;
    const archivedTasks = tasks.filter(t => t && t.archived === true).length;

    const productivityScore = totalCount > 0 ? Math.round((completedTasks / totalCount) * 100) : 0;

    // Calculate user daily streaks safely using the corrected schema 'date'
    const uniqueActiveDays = new Set(sessions.map(s => s.date ? new Date(s.date).toDateString() : ''));
    uniqueActiveDays.delete('');
    
    let streakDays = 0;
    let traceDate = new Date();
    
    while (uniqueActiveDays.has(traceDate.toDateString())) {
      streakDays++;
      traceDate.setDate(traceDate.getDate() - 1);
    }
    
    if (streakDays === 0) {
      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      traceDate = yesterday;
      while (uniqueActiveDays.has(traceDate.toDateString())) {
        streakDays++;
        traceDate.setDate(traceDate.getDate() - 1);
      }
    }

    const avgSessionSeconds = sessions.length ? Math.floor(totalFocusSeconds / sessions.length) : 0;

    return res.status(200).json({
      summary: {
        tasks: completedTasks,
        focus: `${totalFocusSeconds}s`,
        score: productivityScore
      },
      trend: {
        tasks: totalTasks > 0 ? 'Active' : '0%',
        focus: totalFocusSeconds > 0 ? `+${totalFocusSeconds}s` : '0s',
        score: `${productivityScore}%`
      },
      bars: bars,
      totalTasks: totalCount,
      bestDay: bestDay,
      avgPerDay: Math.round(completedTasks / 7) || 0,
      focusStats: {
        total: `${totalFocusSeconds}s`,
        avg: `${avgSessionSeconds}s`,
        sessions: sessions.length
      },
      completion: {
        completed: totalCount > 0 ? Math.round((completedTasks / totalCount) * 100) : 0,
        pending: totalCount > 0 ? Math.round((pendingTasks / totalCount) * 100) : 0,
        archived: totalCount > 0 ? Math.round((archivedTasks / totalCount) * 100) : 0
      },
      streakDays: streakDays,
      insight: totalFocusSeconds > 1800 
        ? "Excellent concentration today! Your deep work blocks are scaling effectively." 
        : "Consistency beats intensity. Try starting a small focus session to build momentum."
    });

  } catch (error) {
    console.error("Analytics Backend Error:", error);
    return res.status(500).json({ message: "Internal server data compilation error." });
  }
};

module.exports = { getAnalyticsData };