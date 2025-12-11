import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';

export default function CommentList({ comments = [] }) {
  return (
    <View style={s.wrap}>
      <Text style={s.heading}>Comments ({comments.length})</Text>
      <FlatList
        data={comments}
        keyExtractor={(c, i) => c.id ? String(c.id) : String(i)}
        renderItem={({ item }) => (
          <View style={s.item}>
            <Text style={s.author}>{item.authorName || 'Anonymous'}</Text>
            <Text style={s.text}>{item.text}</Text>
            <Text style={s.date}>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={s.empty}>Be the first to comment</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 12, flex: 1 },
  heading: { fontWeight: '700', marginBottom: 8 },
  item: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  author: { fontWeight: '700' },
  text: { marginTop: 4, color: '#222' },
  date: { marginTop: 6, color: '#888', fontSize: 12 },
  empty: { color: '#666' },
});