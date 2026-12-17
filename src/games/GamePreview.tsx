// Opens one game on its own: ?game=<id>&puzzle=<n>. Saves under its own key, so testing never
// touches real progress. Not linked from the home screen.
import { useState } from 'react';
import { MiniGamePlay, MiniGameResult } from '../app/MiniGameScreens';
import { gameShare } from '../app/share';
import { browserStorage } from '../app/storage';
import { Button, Text } from '../ui';
import { ALL_GAMES } from './index';

export default function GamePreview() {
  const params = new URLSearchParams(window.location.search);
  const game = ALL_GAMES.find(({ id }) => id === params.get('game'));
  const puzzle = Math.max(1, Number.parseInt(params.get('puzzle') ?? '1', 10) || 1);
  const [detail, setDetail] = useState<unknown>(null);
  const [round, setRound] = useState(0);
  if (!game) return <Text>No game by that name.</Text>;

  const day = game.firstDay + puzzle - 1;
  if (detail !== null) {
    // Through JSON and read(), as it is when it comes back from storage or the server.
    const read = game.read(JSON.parse(JSON.stringify(detail)));
    if (read === null) return <Text>read() turned this result down: {JSON.stringify(detail)}</Text>;
    const footer = (
      <>
        <pre data-testid="share" style={{ whiteSpace: 'pre-wrap' }}>
          {`${game.label(read)} | ${game.points(read)} points\n${gameShare(game.name, day, game.share(read))}`}
        </pre>
        <Button
          block
          onClick={() => {
            setDetail(null);
            setRound((n) => n + 1);
          }}
        >
          Play again
        </Button>
      </>
    );
    return <MiniGameResult game={game} day={day} puzzle={puzzle} detail={read} footer={footer} />;
  }
  return (
    <MiniGamePlay
      key={round}
      game={game}
      day={day}
      puzzle={puzzle}
      storage={browserStorage()}
      saveKey={`blueberry-daily:game-preview:${game.id}:${puzzle}`}
      onFinished={setDetail}
      onBack={() => window.location.reload()}
    />
  );
}
