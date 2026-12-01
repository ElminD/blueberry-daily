import { useState } from 'react';
import type { LevelResults as LevelResultsData } from './game/play';
import { makeLevel } from './levels/test-level';
import { LevelResults, PlayLevel } from './screens';
import { Button, Heading, Panel, Screen, Text } from './ui';
import { KitPreview } from './ui/KitPreview';

function wantsKitPreview(): boolean {
  return new URLSearchParams(window.location.search).has('kit');
}

function wantsPlayPreview(): boolean {
  return new URLSearchParams(window.location.search).has('play');
}

/** Temporary dev route (`?play`) for checking the play screens with a sample Level. */
function PlayPreview() {
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<LevelResultsData | null>(null);

  if (results) {
    return (
      <LevelResults
        results={results}
        footer={
          <Button
            block
            onClick={() => {
              setResults(null);
              setRound((n) => n + 1);
            }}
          >
            Play again
          </Button>
        }
      />
    );
  }
  return <PlayLevel key={round} level={makeLevel(1)} onFinished={setResults} />;
}

export default function App() {
  if (wantsKitPreview()) {
    return <KitPreview />;
  }

  if (wantsPlayPreview()) {
    return <PlayPreview />;
  }

  return (
    <Screen centered>
      <Panel tone="blue" centered>
        <Heading level={1}>Blueberry Daily</Heading>
        <Text muted>Blueberry is getting ready.</Text>
      </Panel>
    </Screen>
  );
}
