import { useLocalSearchParams } from 'expo-router';
import { ScreenFrame, useClose } from '../src/components/ScreenFrame';
import { Body, Card } from '../src/components/ui';
import { orderedNotes } from '../src/notes';
import { useActiveRefresh } from '../src/state/LedgerProvider';

export default function Notes() {
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  useActiveRefresh();
  return <ScreenFrame title="알아두기" onBack={useClose('/settings')}>
    {orderedNotes(topic).map(note => <Card key={note.topic} title={note.title}>
      {note.lines.map(line => <Body key={line}>{line}</Body>)}
    </Card>)}
  </ScreenFrame>;
}
