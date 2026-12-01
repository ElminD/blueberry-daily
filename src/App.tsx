import { Heading, Panel, Screen, Text } from './ui';
import { KitPreview } from './ui/KitPreview';

function wantsKitPreview(): boolean {
  return new URLSearchParams(window.location.search).has('kit');
}

export default function App() {
  if (wantsKitPreview()) {
    return <KitPreview />;
  }

  return (
    <Screen centered>
      <Panel tone="night" centered>
        <Heading level={1}>Blueberry Daily</Heading>
        <Text muted>Blueberry is getting ready.</Text>
      </Panel>
    </Screen>
  );
}
