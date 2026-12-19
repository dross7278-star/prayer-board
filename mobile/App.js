import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const themes = [
  { name: 'BUILD', subtitle: 'Brick by Brick, Prayer by Prayer', answered: 'Look What God Built!', color: '#e7ece0' },
  { name: 'ROOTED', subtitle: 'Rooted and Grounded in Love', answered: 'Look What God Grew!', color: '#e5ebdf' },
  { name: 'FAITH IN BLOOM', subtitle: 'A Garden of Prayers', answered: 'In Full Bloom', color: '#f2e7e5' },
  { name: 'OPEN HEAVEN', subtitle: 'Praying With Expectation', answered: 'Heaven Answered', color: '#e3ebee' },
  { name: 'FIRM FOUNDATION', subtitle: 'Standing on His Promises', answered: 'Standing Testimonies', color: '#eee9df' },
  { name: 'WALL OF FAITH', subtitle: 'Believe. Pray. Trust.', answered: 'God Did It!', color: '#e9e7ef' },
];
const categories = ['Health & Healing', 'Family', 'Finances', 'Career & Business', 'Faith & Spiritual Growth', 'Relationships', 'Other'];
const initialBoards = [
  {
    name: 'Personal', theme: 0, prayers: [
      { id: '1', category: 'Health & Healing', text: "Pray for a husband's healing.", count: 12, answered: false, anonymous: false, prayed: false },
      { id: '2', category: 'Finances', text: 'Pray for financial provision.', count: 8, answered: false, anonymous: false, prayed: false },
      { id: '3', category: 'Family', text: 'Pray for family restoration.', count: 5, answered: false, anonymous: false, prayed: false },
      { id: '4', category: 'Career & Business', text: 'Employment opportunity received.', count: 0, answered: true, anonymous: false, prayed: false },
    ],
  },
  { name: 'Church', theme: 0, prayers: [] },
  { name: 'Family', theme: 0, prayers: [] },
  { name: 'Organization', theme: 0, prayers: [] },
];

function Choice({ label, selected, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function Check({ label, value, onChange }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.checkRow}>
      <View style={[styles.checkbox, value && styles.checked]}><Text style={styles.checkmark}>{value ? '✓' : ''}</Text></View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const [boards, setBoards] = useState(initialBoards);
  const [boardIndex, setBoardIndex] = useState(0);
  const [category, setCategory] = useState(categories[0]);
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const board = boards[boardIndex];
  const theme = themes[board.theme];
  const active = board.prayers.filter((prayer) => !prayer.answered);
  const answered = board.prayers.filter((prayer) => prayer.answered);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  function updateBoard(update) {
    setBoards((previous) => previous.map((item, index) => index === boardIndex ? update(item) : item));
  }

  function updatePrayer(id, update) {
    updateBoard((current) => ({ ...current, prayers: current.prayers.map((prayer) => prayer.id === id ? update(prayer) : prayer) }));
  }

  function selectBoard(index) {
    setBoardIndex(index);
    setCategory(categories[0]);
    setText('');
    setAnonymous(false);
    setConfirmed(false);
    setError('');
  }

  function addPrayer() {
    if (!text.trim()) { setError('Please enter a prayer request.'); return; }
    if (words > 25) { setError('Please keep your request to 25 words or fewer.'); return; }
    if (!confirmed) { setError('Please confirm the request contains no identifying details.'); return; }
    const prayer = { id: `${Date.now()}-${Math.random()}`, category, text: text.trim(), count: 0, answered: false, anonymous, prayed: false };
    updateBoard((current) => ({ ...current, prayers: [prayer, ...current.prayers] }));
    setText('');
    setCategory(categories[0]);
    setAnonymous(false);
    setConfirmed(false);
    setError('');
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.brand}>✦  Prayer<Text style={styles.brandAccent}>Space</Text></Text>
          <Text style={styles.demoBadge}>DEMO</Text>
        </View>
        <Text style={styles.kicker}>YOUR PRAYER BOARDS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>
          {boards.map((item, index) => <Choice key={item.name} label={item.name} selected={index === boardIndex} onPress={() => selectBoard(index)} />)}
        </ScrollView>

        <View style={[styles.hero, { backgroundColor: theme.color }]}>
          <Text style={styles.heroKicker}>✦  A PLACE TO GATHER IN FAITH</Text>
          <Text style={styles.heroTitle}>{theme.name}</Text>
          <Text style={styles.heroSubtitle}>{theme.subtitle}</Text>
          <Text style={styles.verse}>“Except the Lord build the house, they labour in vain that build it.”</Text>
          <Text style={styles.verseRef}>PSALM 127:1 · KJV</Text>
        </View>
        <Text style={[styles.kicker, styles.themeLabel]}>BOARD THEME</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>
          {themes.map((item, index) => <Choice key={item.name} label={item.name} selected={index === board.theme} onPress={() => updateBoard((current) => ({ ...current, theme: index }))} />)}
        </ScrollView>

        <Text style={styles.kicker}>WELCOME TO YOUR PRAYER BOARD</Text>
        <Text style={styles.heading}>Every prayer has a place.</Text>
        <Text style={styles.description}>A space to lift one another up and celebrate what God has done.</Text>
        <View style={styles.stats}>
          <View><Text style={styles.statNumber}>{active.length}</Text><Text style={styles.statLabel}>ACTIVE PRAYERS</Text></View>
          <View style={styles.statDivider} />
          <View><Text style={styles.statNumber}>{answered.length}</Text><Text style={styles.statLabel}>ANSWERED PRAYERS</Text></View>
        </View>
        <View style={styles.notice}><Text style={styles.noticeText}><Text style={styles.bold}>A note about this demo. </Text>Use fictional or already generalized requests only. There is no privacy screening, secure storage, or real anonymous submission.</Text></View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>✧  Add a prayer</Text>
          <Text style={styles.description}>Share what's on your heart.</Text>
          <Text style={styles.formLabel}>PRAYER CATEGORY</Text>
          <View style={styles.categoryChoices}>{categories.map((item) => <Choice key={item} label={item} selected={item === category} onPress={() => setCategory(item)} />)}</View>
          <Text style={styles.formLabel}>GENERALIZED PRAYER REQUEST</Text>
          <TextInput
            accessibilityLabel="Generalized prayer request"
            style={styles.input}
            multiline
            maxLength={250}
            placeholder="Write a short, generalized prayer request..."
            placeholderTextColor="#a5a79d"
            value={text}
            onChangeText={(value) => { setText(value); setError(''); }}
          />
          <Text style={styles.hint}>Keep it general and to 25 words or fewer.  {words} / 25</Text>
          <Check label="Submit anonymously (demo label only)" value={anonymous} onChange={setAnonymous} />
          <Check label="I confirm this request contains no names or identifying details." value={confirmed} onChange={setConfirmed} />
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <Pressable accessibilityRole="button" onPress={addPrayer} style={styles.primaryButton}><Text style={styles.primaryText}>＋  Add prayer card</Text></Pressable>
        </View>

        <Text style={styles.kicker}>LIFTING EACH OTHER UP</Text>
        <Text style={styles.heading}>The prayer wall ✦</Text>
        <Text style={styles.description}>Join in prayer for these intentions.</Text>
        <View style={styles.cardList}>
          {active.length === 0 && <Text style={styles.empty}>No prayers here yet. Add a fictional prayer to begin.</Text>}
          {active.map((prayer) => (
            <View style={styles.card} key={prayer.id}>
              <Text style={styles.cardCategory}>{prayer.category.toUpperCase()}</Text>
              <Text style={styles.cardText}>{prayer.text}</Text>
              <Text style={styles.cardAuthor}>{prayer.anonymous ? 'Shared anonymously' : 'Shared with this board'}</Text>
              <View style={styles.cardActions}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: prayer.prayed }} onPress={() => updatePrayer(prayer.id, (item) => ({ ...item, prayed: !item.prayed, count: item.count + (item.prayed ? -1 : 1) }))}><Text style={styles.action}>{prayer.prayed ? '♥ Prayed' : '♡ I Prayed'}</Text></Pressable>
                <Text style={styles.prayedCount}>{prayer.count} prayed</Text>
                <Pressable accessibilityRole="button" onPress={() => updatePrayer(prayer.id, (item) => ({ ...item, answered: true }))}><Text style={styles.action}>Mark answered →</Text></Pressable>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.kicker}>A REASON TO REJOICE</Text>
        <Text style={styles.heading}>{theme.answered} ✦</Text>
        <Text style={styles.description}>Celebrating prayers and moments of gratitude.</Text>
        <View style={styles.cardList}>
          {answered.length === 0 && <Text style={styles.empty}>Answered prayers will appear here.</Text>}
          {answered.map((prayer) => (
            <View style={styles.answeredCard} key={prayer.id}>
              <Text style={styles.cardCategory}>{prayer.category.toUpperCase()}</Text>
              <Text style={styles.answeredText}>✓  {prayer.text}</Text>
              <Pressable accessibilityRole="button" onPress={() => updatePrayer(prayer.id, (item) => ({ ...item, answered: false }))}><Text style={styles.action}>Return to prayer wall →</Text></Pressable>
            </View>
          ))}
        </View>
        <Text style={styles.footer}>PrayerSpace  ✦  A place for every prayer.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#faf9f6' },
  screen: { paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 45 : 65, paddingBottom: 35, maxWidth: 700, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  brand: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 26, color: '#3e4e39' },
  brandAccent: { color: '#87997a' },
  demoBadge: { color: '#85927b', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  kicker: { color: '#96a189', fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 10, marginTop: 26 },
  choices: { gap: 8, paddingBottom: 3 },
  chip: { paddingHorizontal: 13, paddingVertical: 9, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e8e9e1', borderRadius: 20 },
  chipSelected: { backgroundColor: '#e7eee3', borderColor: '#cbd9c4' },
  chipText: { fontSize: 11, color: '#82867a' },
  chipTextSelected: { color: '#506b4a', fontWeight: '700' },
  hero: { borderRadius: 12, padding: 25, marginTop: 22 },
  heroKicker: { color: '#75876d', fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  heroTitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#465642', fontSize: 39, marginTop: 15 },
  heroSubtitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#596c53', fontSize: 17, fontStyle: 'italic', marginTop: 4 },
  verse: { color: '#788873', fontSize: 11, lineHeight: 18, marginTop: 18 },
  verseRef: { color: '#788873', fontSize: 9, fontWeight: '700', marginTop: 6 },
  themeLabel: { marginTop: 18 },
  heading: { color: '#343a31', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 25 },
  description: { color: '#999b91', fontSize: 12, lineHeight: 19, marginTop: 7 },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 25, marginVertical: 24 },
  statNumber: { color: '#718665', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 27 },
  statLabel: { color: '#a4a69a', fontSize: 9, fontWeight: '700', letterSpacing: .6, marginTop: 3 },
  statDivider: { width: 1, height: 35, backgroundColor: '#e2e4dc' },
  notice: { backgroundColor: '#faf4e7', padding: 15, borderRadius: 8, marginBottom: 22 },
  noticeText: { color: '#8a795b', fontSize: 11, lineHeight: 18 },
  bold: { fontWeight: '700' },
  panel: { backgroundColor: '#fff', borderColor: '#ebede5', borderWidth: 1, borderRadius: 10, padding: 20 },
  panelTitle: { color: '#495843', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 22 },
  formLabel: { color: '#777d70', fontSize: 10, fontWeight: '700', letterSpacing: .8, marginTop: 22, marginBottom: 10 },
  categoryChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  input: { borderColor: '#e4e7df', borderWidth: 1, borderRadius: 6, color: '#50554c', minHeight: 110, padding: 12, textAlignVertical: 'top', fontSize: 13 },
  hint: { color: '#aaada3', fontSize: 10, marginTop: 7 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 17 },
  checkbox: { width: 19, height: 19, borderWidth: 1, borderColor: '#a8b6a1', borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: '#7d9272', borderColor: '#7d9272' },
  checkmark: { color: '#fff', fontSize: 13 },
  checkLabel: { flex: 1, color: '#747a6f', fontSize: 12, lineHeight: 18 },
  error: { color: '#a44439', fontSize: 12, marginTop: 12 },
  primaryButton: { backgroundColor: '#7d9272', borderRadius: 6, padding: 15, alignItems: 'center', marginTop: 20 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  cardList: { gap: 10, marginTop: 16 },
  card: { backgroundColor: '#f1f3ed', borderColor: '#e8ece3', borderWidth: 1, borderRadius: 9, padding: 18 },
  cardCategory: { color: '#90a085', fontSize: 9, fontWeight: '700', letterSpacing: .8 },
  cardText: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#535c4e', fontSize: 19, lineHeight: 26, marginVertical: 13 },
  cardAuthor: { color: '#a4a89d', fontSize: 10 },
  cardActions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14, borderTopWidth: 1, borderTopColor: '#e1e6dd', marginTop: 15, paddingTop: 13 },
  action: { color: '#718b68', fontSize: 11, fontWeight: '700' },
  prayedCount: { color: '#a2aa9c', fontSize: 10, flex: 1 },
  empty: { color: '#999f93', fontSize: 12, padding: 18, lineHeight: 19 },
  answeredCard: { backgroundColor: '#fbf7ef', borderColor: '#f1ebdf', borderWidth: 1, borderRadius: 9, padding: 17 },
  answeredText: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#68685b', fontSize: 16, marginVertical: 10 },
  footer: { color: '#b0b2a7', fontSize: 11, textAlign: 'center', marginTop: 40 },
});
