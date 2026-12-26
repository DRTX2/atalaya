export default function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      <div className="skeleton" style={{ height: '2.2rem', width: '16rem', marginBottom: '2rem' }} />
      <div className="skeleton" style={{ height: '22rem' }} />
    </div>
  );
}
