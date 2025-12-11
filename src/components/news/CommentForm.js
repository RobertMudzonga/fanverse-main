import React, { useState } from 'react';
import { View, TextInput, Button, StyleSheet } from 'react-native';

export default function CommentForm({ onSubmit }) {
  const [text, setText] = useState('');

  async function submit() {
    if (!text.trim()) return;
    if (onSubmit) {
      await onSubmit(text.trim());
    }
    setText('');
  }

  return (
    <View style={s.wrap}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Write a comment..."
        style={s.input}
        multiline
      />
      <Button title="Post" onPress={submit} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginVertical: 8 },
  input: { minHeight: 40, padding: 8, backgroundColor: '#fff', borderRadius: 6, marginBottom: 8 },
});