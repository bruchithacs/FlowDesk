// screens/main/TasksScreen.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  SafeAreaView,
  StatusBar,
  Platform,
  Modal,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tasksApi } from '../../api/tasks';

const FILTERS = [
  { key: 'all',       label: 'All'           },
  { key: 'pending',   label: 'Pending'       },
  { key: 'completed', label: 'Completed'     },
  { key: 'high',      label: 'High Priority' },
];

const TAGS    = ['High', 'Medium', 'Low'];
const TAG_CFG = {
  High:   { bg: '#FEF2F2', text: '#DC2626' },
  Medium: { bg: '#FFFBEB', text: '#D97706' },
  Low:    { bg: '#F0FDF4', text: '#16A34A' },
};

// ─── Add / Edit Modal ─────────────────────────────────────────────────────────

function TaskModal({ visible, task, onSave, onClose }) {
  const [title, setTitle]   = useState('');
  const [sub,   setSub]     = useState('');
  const [tag,   setTag]     = useState('Medium');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setSub(task.sub);
      setTag(task.tag);
    } else {
      setTitle('');
      setSub('');
      setTag('Medium');
    }
  }, [task, visible]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), sub: sub.trim() || 'No due date', tag });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={m.overlay} />
      </TouchableWithoutFeedback>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={m.kvContainer}
      >
        <View style={m.sheet}>
          <View style={m.handle} />
          <Text style={m.sheetTitle}>{task ? 'Edit Task' : 'New Task'}</Text>

          <Text style={m.label}>Task title</Text>
          <TextInput
            style={m.input}
            value={title}
            onChangeText={setTitle}
            placeholder="What needs to be done?"
            placeholderTextColor="#9CA3AF"
            autoFocus
            returnKeyType="next"
          />

          <Text style={m.label}>Due date / notes</Text>
          <TextInput
            style={m.input}
            value={sub}
            onChangeText={setSub}
            placeholder="e.g. Due 3:00 PM · Design"
            placeholderTextColor="#9CA3AF"
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          <Text style={m.label}>Priority</Text>
          <View style={m.tagRow}>
            {TAGS.map(t => {
              const cfg = TAG_CFG[t];
              const active = tag === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setTag(t)}
                  style={[
                    m.tagChip,
                    { backgroundColor: active ? cfg.bg : '#F9FAFB' },
                    active && { borderColor: cfg.text },
                  ]}
                >
                  <Text style={[m.tagChipText, { color: active ? cfg.text : '#9CA3AF' }]}>{t}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={m.btnRow}>
            <Pressable style={m.cancelBtn} onPress={onClose}>
              <Text style={m.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[m.saveBtn, !title.trim() && m.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!title.trim()}
            >
              <Text style={m.saveText}>{task ? 'Save changes' : 'Add task'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Action Sheet (Edit / Delete) ─────────────────────────────────────────────

function ActionSheet({ visible, task, onEdit, onArchive, onDelete, onClose }) {
  if (!task) return null;
  const tag = TAG_CFG[task.tag] || TAG_CFG.Medium;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}><View style={a.overlay} /></TouchableWithoutFeedback>
      <View style={a.sheet}>
        <View style={a.handle} />

        <View style={a.preview}>
          <Text style={a.previewTitle} numberOfLines={2}>{task.title}</Text>
          <View style={[a.previewTag, { backgroundColor: tag.bg }]}>
            <Text style={[a.previewTagText, { color: tag.text }]}>{task.tag}</Text>
          </View>
        </View>

        <View style={a.divider} />

        {/* Edit Button */}
        <Pressable style={a.action} onPress={onEdit}>
          <View style={[a.actionIcon, { backgroundColor: '#EFF6FF' }]}><Ionicons name="create-outline" size={18} color="#3B82F6" /></View>
          <View style={a.actionBody}><Text style={a.actionTitle}>Edit task</Text></View>
          <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
        </Pressable>

        <View style={a.divider} />

        {/* Archive Button */}
        <Pressable style={a.action} onPress={onArchive}>
          <View style={[a.actionIcon, { backgroundColor: '#F3F4F6' }]}><Ionicons name="archive-outline" size={18} color="#6B7280" /></View>
          <View style={a.actionBody}><Text style={a.actionTitle}>Archive task</Text></View>
          <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
        </Pressable>

        <View style={a.divider} />

        {/* DELETE PERMANENTLY Button */}
        <Pressable style={a.action} onPress={() => onDelete(task.id)}>
          <View style={[a.actionIcon, { backgroundColor: '#FEF2F2' }]}><Ionicons name="trash-outline" size={18} color="#DC2626" /></View>
          <View style={a.actionBody}><Text style={[a.actionTitle, { color: '#DC2626' }]}>Delete Permanently</Text></View>
          <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
        </Pressable>

        <Pressable style={a.cancelBtn} onPress={onClose}><Text style={a.cancelText}>Cancel</Text></Pressable>
      </View>
    </Modal>
  );
}
// ─── Task Card ────────────────────────────────────────────────────────────────

const TaskCard = React.memo(function TaskCard({ task, onToggle, onPress }) {
  const tag = TAG_CFG[task.tag] || TAG_CFG.Medium;
  return (
    <Pressable
      style={({ pressed }) => [s.taskCard, pressed && s.taskCardPressed]}
      onPress={() => onPress(task)}
    >
      <Pressable
        onPress={() => onToggle(task.id)}
        hitSlop={8}
        style={[s.checkbox, task.done ? s.cbDone : s.cbUndone]}
      >
        {task.done && <Ionicons name="checkmark" size={13} color="#fff" />}
      </Pressable>

      <View style={s.taskBody}>
        <Text style={[s.taskTitle, task.done && s.taskTitleDone]} numberOfLines={1}>
          {task.title}
        </Text>
        <View style={s.taskSubRow}>
          <Ionicons name="time-outline" size={11} color="#9CA3AF" />
          <Text style={s.taskSub} numberOfLines={1}>{task.sub}</Text>
        </View>
      </View>

      <View style={[s.tag, { backgroundColor: tag.bg }]}>
        <Text style={[s.tagText, { color: tag.text }]}>{task.tag}</Text>
      </View>

      <Ionicons name="ellipsis-horizontal" size={16} color="#D1D5DB" style={{ marginLeft: 4 }} />
    </Pressable>
  );
});

// ─── Archived Task Card ───────────────────────────────────────────────────────

const ArchivedCard = React.memo(function ArchivedCard({ item, onRestore, onDeletePermanently }) {
  const tag = TAG_CFG[item.tag] || TAG_CFG.Medium;
  return (
    <View style={ar.card}>
      <View style={ar.cardHeader}>
        <View style={[ar.typeChip, item.done ? ar.typeCompleted : ar.typeDeleted]}>
          <Ionicons
            name={item.done ? 'checkmark-circle-outline' : 'archive-outline'}
            size={11}
            color={item.done ? '#16A34A' : '#DC2626'}
          />
          <Text style={[ar.typeText, { color: item.done ? '#16A34A' : '#DC2626' }]}>
            {item.done ? 'Completed' : 'Archived'}
          </Text>
        </View>
        <View style={[s.tag, { backgroundColor: tag.bg }]}>
          <Text style={[s.tagText, { color: tag.text }]}>{item.tag}</Text>
        </View>
      </View>

      <Text style={ar.title} numberOfLines={1}>{item.title}</Text>
      <View style={ar.subRow}>
        <Ionicons name="time-outline" size={11} color="#9CA3AF" />
        <Text style={ar.sub} numberOfLines={1}>{item.sub}</Text>
      </View>

      <View style={ar.actions}>
        <Pressable
          style={({ pressed }) => [ar.restoreBtn, pressed && ar.btnPressed]}
          onPress={() => onRestore(item.id)}
        >
          <Ionicons name="refresh-outline" size={14} color="#3B82F6" />
          <Text style={ar.restoreText}>Restore</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [ar.deleteBtn, pressed && ar.btnPressed]}
          onPress={() => onDeletePermanently(item.id)}
        >
          <Ionicons name="trash-outline" size={14} color="#DC2626" />
          <Text style={ar.deleteText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
});

// ─── Archive Modal ────────────────────────────────────────────────────────────

function ArchiveModal({ visible, archivedTasks, onClose, onRestore, onDeletePermanently }) {
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 1,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  const completedItems = archivedTasks.filter(i => i.done);
  const deletedItems   = archivedTasks.filter(i => !i.done);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={ar.overlay} />
      </TouchableWithoutFeedback>

      <Animated.View style={[ar.sheet, { transform: [{ translateY }] }]}>
        <View style={ar.handle} />
        <View style={ar.sheetHeader}>
          <View style={ar.sheetTitleRow}>
            <View style={ar.sheetIconWrap}>
              <Ionicons name="archive-outline" size={18} color="#6B7280" />
            </View>
            <View>
              <Text style={ar.sheetTitle}>Archive</Text>
              <Text style={ar.sheetSub}>{archivedTasks.length} archived tasks</Text>
            </View>
          </View>
          <Pressable style={ar.closeBtn} onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={18} color="#6B7280" />
          </Pressable>
        </View>

        <ScrollView
          style={ar.scroll}
          contentContainerStyle={ar.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {archivedTasks.length === 0 ? (
            <View style={ar.emptyWrap}>
              <View style={ar.emptyIcon}>
                <Ionicons name="archive-outline" size={36} color="#D1D5DB" />
              </View>
              <Text style={ar.emptyTitle}>No archived tasks</Text>
              <Text style={ar.emptySub}>Completed or removed tasks will appear here</Text>
            </View>
          ) : (
            <>
              {completedItems.length > 0 && (
                <>
                  <Text style={ar.sectionLbl}>COMPLETED · {completedItems.length}</Text>
                  {completedItems.map(item => (
                    <ArchivedCard
                      key={item.id}
                      item={item}
                      onRestore={onRestore}
                      onDeletePermanently={onDeletePermanently}
                    />
                  ))}
                </>
              )}

              {deletedItems.length > 0 && (
                <>
                  {completedItems.length > 0 && <View style={ar.sep} />}
                  <Text style={ar.sectionLbl}>ARCHIVED · {deletedItems.length}</Text>
                  {deletedItems.map(item => (
                    <ArchivedCard
                      key={item.id}
                      item={item}
                      onRestore={onRestore}
                      onDeletePermanently={onDeletePermanently}
                    />
                  ))}
                </>
              )}
            </>
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ onAdd }) {
  return (
    <View style={s.emptyWrap}>
      <View style={s.emptyIcon}>
        <Ionicons name="clipboard-outline" size={36} color="#D1D5DB" />
      </View>
      <Text style={s.emptyTitle}>No tasks here</Text>
      <Text style={s.emptySub}>Add your first task to get started</Text>
      <Pressable style={s.emptyBtn} onPress={onAdd}>
        <Ionicons name="add" size={16} color="#3B82F6" />
        <Text style={s.emptyBtnText}>Add a task</Text>
      </Pressable>
    </View>
  );
}

// ─── Tasks Screen ─────────────────────────────────────────────────────────────

export default function TasksScreen() {
  const [tasks,          setTasks]          = useState([]);
  const [archivedTasks,  setArchivedTasks]  = useState([]);
  const [search,         setSearch]         = useState('');
  const [activeFilter,   setActiveFilter]   = useState('all');
  const [modalVisible,   setModalVisible]   = useState(false);
  const [editingTask,    setEditingTask]     = useState(null);
  const [sheetVisible,   setSheetVisible]   = useState(false);
  const [selectedTask,   setSelectedTask]   = useState(null);
  const [archiveVisible, setArchiveVisible] = useState(false);

  const refreshTasks = useCallback(async () => {
    try {
      const [active, archived] = await Promise.all([
        tasksApi.getTasks(),
        tasksApi.getArchivedTasks(),
      ]);
      setTasks(active || []);
      setArchivedTasks(archived || []);
    } catch (error) {
      console.error("Refresh Error:", error);
    }
  }, []);

  useEffect(() => {
    refreshTasks();
  }, [refreshTasks]);

  const filtered = tasks.filter(t => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (activeFilter === 'pending')   return !t.done;
    if (activeFilter === 'completed') return t.done;
    if (activeFilter === 'high')      return t.tag === 'High';
    return true;
  });
  const pending   = filtered.filter(t => !t.done);
  const completed = filtered.filter(t =>  t.done);

  // Find this function around line 352
const toggleTask = useCallback(async (id) => {
  try {
    const task = tasks.find(t => t.id === id);
    if (task) {
      // FIX: Only toggle 'done', keep 'archived' as false
      await tasksApi.updateTask(id, { 
        done: !task.done, 
        archived: false 
      });
      await refreshTasks();
    }
  } catch (error) {
    console.error("Toggle Error:", error);
  }
}, [tasks, refreshTasks]);

  const openSheet = (task) => { setSelectedTask(task); setSheetVisible(true); };
  const closeSheet = () => { setSheetVisible(false); setSelectedTask(null); };
  const openAdd = () => { setEditingTask(null); setModalVisible(true); };
  
  const openEdit = () => {
    const taskToEdit = selectedTask;
    closeSheet();
    setTimeout(() => {
      setEditingTask(taskToEdit);
      setModalVisible(true);
    }, 100);
  };

  const handleArchive = async () => {
    if (!selectedTask) return;
    try {
      await tasksApi.updateTask(selectedTask.id, { archived: true });
      await refreshTasks();
      closeSheet();
    } catch (error) {}
  };

  const handleSave = async (data) => {
    try {
      if (editingTask) {
        await tasksApi.updateTask(editingTask.id, data);
      } else {
        await tasksApi.create(data);
      }
      await refreshTasks();
      setModalVisible(false);
    } catch (error) {}
  };

  const handleRestore = async (id) => {
  try {
    // When restoring, we want it back in the main list and uncompleted
    await tasksApi.updateTask(id, { 
      archived: false, 
      done: false 
    });
    await refreshTasks();
  } catch (error) {
    console.error("Restore Error:", error);
  }
};

  const handleDeletePermanently = async (id) => {
    try {
      await tasksApi.deleteTask(id);
      await refreshTasks();
    } catch (error) {}
  };

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Tasks</Text>
          <Text style={s.headerSub}>{tasks.length} tasks · {pending.length} pending</Text>
        </View>
        <Pressable style={s.iconBtn} onPress={() => setArchiveVisible(true)}>
          <Ionicons name="archive-outline" size={19} color="#6B7280" />
          {archivedTasks.length > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{archivedTasks.length}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <View style={s.searchWrap}>
        <View style={s.searchBox}>
          <Ionicons name="search-outline" size={17} color="#9CA3AF" />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search tasks..."
          />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filtersRow}>
        {FILTERS.map(f => (
          <Pressable
            key={f.key}
            onPress={() => setActiveFilter(f.key)}
            style={[s.chip, activeFilter === f.key ? s.chipActive : s.chipInactive]}
          >
            <Text style={[s.chipText, activeFilter === f.key ? s.chipTextActive : s.chipTextInactive]}>{f.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        {filtered.length === 0 ? (
          <EmptyState onAdd={openAdd} />
        ) : (
          <>
            {pending.length > 0 && (
              <>
                <Text style={s.sectionLbl}>PENDING · {pending.length}</Text>
                <View style={s.taskList}>{pending.map(t => <TaskCard key={t.id} task={t} onToggle={toggleTask} onPress={openSheet} />)}</View>
              </>
            )}
            {completed.length > 0 && (
              <>
                <View style={s.sep} />
                <Text style={s.sectionLbl}>COMPLETED · {completed.length}</Text>
                <View style={s.taskList}>{completed.map(t => <TaskCard key={t.id} task={t} onToggle={toggleTask} onPress={openSheet} />)}</View>
              </>
            )}
          </>
        )}
      </ScrollView>

      <Pressable style={s.fab} onPress={openAdd}><Ionicons name="add" size={26} color="#fff" /></Pressable>

      <ActionSheet 
  visible={sheetVisible} 
  task={selectedTask} 
  onEdit={openEdit} 
  onArchive={handleArchive} // Moves to archive
  onDelete={(id) => { 
    handleDeletePermanently(id); 
    closeSheet(); 
  }} // Deletes from DB
  onClose={closeSheet} 
/>
      <TaskModal visible={modalVisible} task={editingTask} onSave={handleSave} onClose={() => setModalVisible(false)} />
      <ArchiveModal visible={archiveVisible} archivedTasks={archivedTasks} onRestore={handleRestore} onDeletePermanently={handleDeletePermanently} onClose={() => setArchiveVisible(false)} />
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
// (Keep all your existing 'const s', 'const a', 'const m', 'const ar' style definitions exactly as they were in your file)
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F9FAFB', paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  headerSub:   { fontSize: 12, color: '#9CA3AF' },
  iconBtn: { width: 36, height: 36, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -5, right: -5, minWidth: 16, height: 16, backgroundColor: '#EF4444', borderRadius: 99, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#F9FAFB' },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#fff' },
  searchWrap: { paddingHorizontal: 16, marginVertical: 16 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  searchInput: { flex: 1, fontSize: 14, color: '#111827' },
  filtersRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, height: 40, marginBottom: 12 },
  chip: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 99, borderWidth: 1.5 },
  chipActive: { backgroundColor: '#3B82F6', borderColor: '#3B82F6' },
  chipInactive: { backgroundColor: '#fff', borderColor: '#E5E7EB' },
  chipText: { fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: '#fff' },
  chipTextInactive: { color: '#6B7280' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  sectionLbl: { paddingHorizontal: 20, paddingBottom: 10, fontSize: 11, fontWeight: '700', color: '#9CA3AF', letterSpacing: 1 },
  taskList: { paddingHorizontal: 16, gap: 8 },
  sep: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 16, marginVertical: 16 },
  taskCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 16, padding: 14, gap: 12 },
  taskCardPressed: { backgroundColor: '#F9FAFB' },
  checkbox: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  cbDone: { backgroundColor: '#3B82F6' },
  cbUndone: { borderWidth: 2, borderColor: '#D1D5DB' },
  taskBody: { flex: 1 },
  taskTitle: { fontSize: 13, fontWeight: '600', color: '#111827' },
  taskTitleDone: { color: '#9CA3AF', textDecorationLine: 'line-through' },
  taskSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  taskSub: { fontSize: 11, color: '#9CA3AF' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  tagText: { fontSize: 10, fontWeight: '700' },
  fab: { position: 'absolute', bottom: 24, right: 20, width: 54, height: 54, backgroundColor: '#3B82F6', borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyIcon: { width: 72, height: 72, backgroundColor: '#F3F4F6', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EFF6FF', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  emptyBtnText: { fontSize: 13, fontWeight: '700', color: '#3B82F6' },
});

const a = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 24, paddingTop: 12 },
  handle: { width: 36, height: 4, backgroundColor: '#E5E7EB', borderRadius: 99, alignSelf: 'center', marginBottom: 16 },
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  previewTitle: { flex: 1, fontSize: 15, fontWeight: '700' },
  previewTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  previewTagText: { fontSize: 11, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 20, marginBottom: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  actionIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionBody: { flex: 1 },
  actionTitle: { fontSize: 14, fontWeight: '600' },
  actionSub: { fontSize: 12, color: '#9CA3AF' },
  cancelBtn: { marginHorizontal: 16, marginTop: 8, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
});

const m = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  kvContainer: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  handle: { width: 36, height: 4, backgroundColor: '#E5E7EB', borderRadius: 99, alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '700', color: '#6B7280', marginBottom: 8 },
  input: { backgroundColor: '#F9FAFB', borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12, padding: 14, marginBottom: 16 },
  tagRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  tagChip: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: '#E5E7EB', alignItems: 'center' },
  tagChipText: { fontSize: 12, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, paddingVertical: 14, backgroundColor: '#F9FAFB', borderRadius: 14, alignItems: 'center' },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#6B7280' },
  saveBtn: { flex: 2, paddingVertical: 14, backgroundColor: '#3B82F6', borderRadius: 14, alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: '#93C5FD' },
  saveText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});

const ar = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#F9FAFB', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', paddingTop: 12 },
  handle: { width: 36, height: 4, backgroundColor: '#D1D5DB', borderRadius: 99, alignSelf: 'center', marginBottom: 16 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  sheetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetIconWrap: { width: 38, height: 38, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  sheetSub: { fontSize: 12, color: '#9CA3AF' },
  closeBtn: { width: 32, height: 32, backgroundColor: '#F3F4F6', borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20 },
  sectionLbl: { fontSize: 11, fontWeight: '700', color: '#9CA3AF', marginBottom: 10 },
  sep: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 20 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 16, padding: 14, marginBottom: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  typeChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  typeCompleted: { backgroundColor: '#F0FDF4' },
  typeDeleted:   { backgroundColor: '#FEF2F2' },
  typeText: { fontSize: 10, fontWeight: '700' },
  title: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
  sub: { fontSize: 11, color: '#9CA3AF', flex: 1 },
  actions: { flexDirection: 'row', gap: 8 },
  restoreBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, backgroundColor: '#EFF6FF', borderRadius: 10 },
  deleteBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, backgroundColor: '#FEF2F2', borderRadius: 10 },
  btnPressed: { opacity: 0.7 },
  restoreText: { fontSize: 12, fontWeight: '700', color: '#3B82F6' },
  deleteText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyIcon: { width: 72, height: 72, backgroundColor: '#F3F4F6', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
});