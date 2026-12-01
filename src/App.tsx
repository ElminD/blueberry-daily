const styles = {
  page: {
    minHeight: '100dvh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: 'env(safe-area-inset-top) 1rem env(safe-area-inset-bottom)',
    background: '#2b1b4d',
    color: '#f1ebff',
    fontFamily: 'system-ui, sans-serif',
    textAlign: 'center',
  },
} as const;

export default function App() {
  return (
    <main style={styles.page}>
      <h1>Blueberry Daily</h1>
      <p>Blueberry is getting ready.</p>
    </main>
  );
}
