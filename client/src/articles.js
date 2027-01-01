import { useEffect, useState } from 'react';

// The articles live in public/articles.json. The server reads the same file for link previews.
let loading;
export function useArticles() {
  const [articles, setArticles] = useState(null);
  useEffect(() => {
    let current = true;
    loading ||= fetch('/articles.json').then((res) => (res.ok ? res.json() : Promise.reject(new Error('not found'))));
    loading.then((list) => { if (current) setArticles(list); }).catch(() => { loading = null; if (current) setArticles([]); });
    return () => { current = false; };
  }, []);
  return articles;
}
