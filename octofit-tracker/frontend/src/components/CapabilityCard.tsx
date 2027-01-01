import { useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/client.js';

type Props<T> = {
  title: string;
  description: string;
  path: string;
  collectionKey: string;
  emptyMessage: string;
  renderItem: (item: T) => ReactNode;
};

export function CapabilityCard<T>({
  title,
  description,
  path,
  collectionKey,
  emptyMessage,
  renderItem,
}: Props<T>) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [items, setItems] = useState<T[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    getJson<Record<string, T[]>>(path)
      .then((response) => {
        const results = response[collectionKey];
        if (!Array.isArray(results)) throw new Error(`The ${title.toLowerCase()} response was invalid`);
        if (active) {
          setItems(results);
          setStatus('ready');
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'An unexpected error occurred');
          setStatus('error');
        }
      });

    return () => {
      active = false;
    };
  }, [collectionKey, path, title]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {status === 'loading' && <p role="status">Loading {title.toLowerCase()}...</p>}
        {status === 'error' && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
        {status === 'ready' && items.length === 0 && <p>{emptyMessage}</p>}
        {status === 'ready' && items.length > 0 && (
          <ul className="list-group list-group-flush">
            {items.map((item, index) => <li className="list-group-item" key={index}>{renderItem(item)}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
