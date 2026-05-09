import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, SafeAreaView, StatusBar, 
  ScrollView, Vibration, ActivityIndicator, Alert, Modal, TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';

// ✅ Pointing to your existing api folder
import { tasksApi } from '../../api/tasks'; 

const MODES = [
  { key: 'focus', label: 'Focus',       duration: 25 * 60, color: '#3B82F6', bgColor: '#EFF6FF', tip: 'Work for 25 minutes.' },
  { key: 'short', label: 'Short Break', duration:  5 * 60, color: '#16A34A', bgColor: '#F0FDF4', tip: 'Take a 5 min break.' },
  { key: 'long',  label: 'Long Break',  duration: 15 * 60, color: '#7C3AED', bgColor: '#F5F3FF', tip: 'Take a 15 min break.' },
];

const RING_SIZE = 220;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function fmtTimer(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function fmtDuration(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h > 0) return `${h}h ${m > 0 ? m + 'm' : ''}`.trim();
  return `${m}m`;
}

function TimerRing({ remaining, total, color, state }) {
  const pct = total > 0 ? remaining / total : 1;
  const offset = CIRCUMFERENCE * (1 - pct);
  const center = RING_SIZE / 2;
  const stateColor = state === 'paused' ? '#F59E0B' : color;

  return (
    <View style={ring.wrap}>
      <Svg width={RING_SIZE} height={RING_SIZE}>
        <Circle cx={center} cy={center} r={RING_RADIUS} stroke="#F3F4F6" strokeWidth={RING_STROKE} fill="none" />
        <Circle
          cx={center} cy={center} r={RING_RADIUS} stroke={stateColor} strokeWidth={RING_STROKE} fill="none"
          strokeLinecap="round" strokeDasharray={CIRCUMFERENCE} strokeDashoffset={offset}
          rotation="-90" origin={`${center},${center}`}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={ring.center}>
          <Text style={ring.time}>{fmtTimer(remaining)}</Text>
          <Text style={[ring.stateLbl, { color: state === 'paused' ? '#F59E0B' : '#9CA3AF' }]}>
            {state === 'running' ? 'IN PROGRESS' : state === 'paused' ? 'PAUSED' : 'READY'}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function FocusScreen() {
  const TEST_TIME = 10; 
  const [modeIdx, setModeIdx] = useState(0);
  const [remaining, setRemaining] = useState(TEST_TIME);
  const [timerState, setTimerState] = useState('idle');
  const [currentTask, setCurrentTask] = useState('');
  const [taskList, setTaskList] = useState([]); // Store tasks from API
  const [sessionsToday, setSessionsToday] = useState(0);
  const [totalFocusSecs, setTotalFocusSecs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false); // Task selection modal
  
  const intervalRef = useRef(null);
  const mode = MODES[modeIdx];

  const loadData = async () => {
    try {
      const [stats, tasks] = await Promise.all([
        tasksApi.getFocusStats(), 
        tasksApi.getTasks()
      ]);
      setSessionsToday(stats.sessionCount || 0);
      setTotalFocusSecs(stats.totalSecondsToday || 0);
      setTaskList(tasks || []);
      if (tasks && tasks.length > 0) setCurrentTask(tasks[0].title);
    } catch (e) {
      console.error("Load Error", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSessionComplete = useCallback(async () => {
    setTimerState('idle');
    clearInterval(intervalRef.current);
    Vibration.vibrate([0, 400, 200, 400]);

    try {
      if (mode.key === 'focus') {
        // Ensure we send a string title
        const title = typeof currentTask === 'object' ? currentTask.title : currentTask;
        
        await tasksApi.logFocusSession(title || "Quick Focus", TEST_TIME);
        
        const updatedStats = await tasksApi.getFocusStats();
        setSessionsToday(updatedStats.sessionCount);
        setTotalFocusSecs(updatedStats.totalSecondsToday);
        
        Alert.alert("Success", "Focus session saved!");
      }
    } catch (e) {
      console.error("Save Error:", e.message);
      Alert.alert("Error", "Could not save session. Check your server connection.");
    }

    setRemaining(TEST_TIME);
  }, [currentTask, mode]);

  const tick = useCallback(() => {
    setRemaining((prev) => {
      if (prev <= 1) {
        handleSessionComplete();
        return 0;
      }
      return prev - 1;
    });
  }, [handleSessionComplete]);

  const toggleTimer = () => {
    if (timerState === 'running') {
      clearInterval(intervalRef.current);
      setTimerState('paused');
    } else {
      setTimerState('running');
      intervalRef.current = setInterval(tick, 1000);
    }
  };

  if (loading) return <View style={s.safe}><ActivityIndicator size="large" color="#3B82F6" /></View>;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={s.scrollContent}>
        <View style={s.header}>
          <Text style={s.headerTitle}>Focus</Text>
          <Text style={s.headerSub}>Stay focused and get things done</Text>
        </View>

        <View style={s.modesRow}>
          {MODES.map((m, i) => (
            <Pressable key={m.key} style={[s.modeChip, modeIdx === i && { backgroundColor: m.color, borderColor: m.color }]} onPress={() => { clearInterval(intervalRef.current); setTimerState('idle'); setModeIdx(i); setRemaining(TEST_TIME); }}>
              <Text style={[s.modeChipText, modeIdx === i && s.modeChipTextActive]}>{m.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={s.timerSection}>
          <TimerRing remaining={remaining} total={TEST_TIME} color={mode.color} state={timerState} />
        </View>

        <View style={s.controls}>
          <Pressable style={[s.mainBtn, { backgroundColor: timerState === 'paused' ? '#F59E0B' : mode.color }]} onPress={toggleTimer}>
            <Ionicons name={timerState === 'running' ? "pause" : "play"} size={20} color="#fff" />
            <Text style={s.mainBtnText}>{timerState === 'running' ? 'Pause' : timerState === 'paused' ? 'Resume' : 'Start'}</Text>
          </Pressable>
          <Pressable style={s.resetBtn} onPress={() => { clearInterval(intervalRef.current); setTimerState('idle'); setRemaining(TEST_TIME); }}>
            <Ionicons name="refresh" size={20} color="#6B7280" />
          </Pressable>
        </View>

        {/* Updated Task Card to be Pressable for Selection */}
        <Pressable style={s.taskCard} onPress={() => setModalVisible(true)}>
          <View style={[s.taskIcon, { backgroundColor: mode.bgColor }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={mode.color} />
          </View>
          <View style={s.taskBody}>
            <Text style={s.taskEyebrow}>FOCUSING ON</Text>
            <Text style={s.taskTitle}>{currentTask || "General Focus"}</Text>
          </View>
          <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
        </Pressable>

        <View style={s.statsRow}>
          <View style={s.statCard}>
            <Text style={s.statVal}>{sessionsToday}</Text>
            <Text style={s.statLbl}>Sessions today</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statVal}>{fmtDuration(totalFocusSecs)}</Text>
            <Text style={s.statLbl}>Focus today</Text>
          </View>
        </View>
      </ScrollView>

      {/* Task Selection Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Task</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.modalList}>
              {taskList.map((task, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  style={s.taskItem} 
                  onPress={() => {
                    setCurrentTask(task.title);
                    setModalVisible(false);
                  }}
                >
                  <Text style={s.taskItemText}>{task.title}</Text>
                  {currentTask === task.title && <Ionicons name="checkmark" size={20} color="#3B82F6" />}
                </TouchableOpacity>
              ))}
              <TouchableOpacity 
                style={s.taskItem} 
                onPress={() => { setCurrentTask("General Focus"); setModalVisible(false); }}
              >
                <Text style={s.taskItemText}>General Focus</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const ring = StyleSheet.create({
    wrap: { width: RING_SIZE, height: RING_SIZE, alignSelf: 'center', position: 'relative' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
    time: { fontSize: 52, fontWeight: '800', color: '#111827', letterSpacing: -2 },
    stateLbl: { fontSize: 11, fontWeight: '700', letterSpacing: 1.8 },
});

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#F9FAFB' },
    scrollContent: { padding: 20 },
    header: { alignItems: 'center', marginBottom: 20 },
    headerTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
    headerSub: { fontSize: 13, color: '#9CA3AF' },
    modesRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    modeChip: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', backgroundColor: '#fff' },
    modeChipText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
    modeChipTextActive: { color: '#fff' },
    timerSection: { marginVertical: 30 },
    controls: { flexDirection: 'row', gap: 12, marginBottom: 30 },
    mainBtn: { flex: 1, flexDirection: 'row', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 10 },
    mainBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    resetBtn: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
    taskCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, borderWidth: 1, borderColor: '#E5E7EB' },
    taskIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    taskBody: { flex: 1 },
    taskEyebrow: { fontSize: 10, fontWeight: '700', color: '#9CA3AF', marginBottom: 2 },
    taskTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
    statsRow: { flexDirection: 'row', gap: 12 },
    statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
    statVal: { fontSize: 20, fontWeight: '800', color: '#111827' },
    statLbl: { fontSize: 12, color: '#9CA3AF' },
    
    // Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '70%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
    taskItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    taskItemText: { fontSize: 16, color: '#374151' }
});