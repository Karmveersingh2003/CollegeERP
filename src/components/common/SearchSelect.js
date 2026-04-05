import { useState, useRef, useEffect } from 'react';
import './SearchSelect.css';

const SearchSelect = ({ options = [], value, onChange, placeholder = 'Select...', labelKey = 'label', valueKey = 'value' }) => {
  const [open, setOpen]       = useState(false);
  const [query, setQuery]     = useState('');
  const ref                   = useRef();

  const selected = options.find(o => o[valueKey] === value);

  const filtered = options.filter(o =>
    String(o[labelKey]).toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const select = (opt) => {
    onChange(opt[valueKey]);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="ss-wrap" ref={ref}>
      <div className={`ss-trigger ${open ? 'ss-open' : ''}`} onClick={() => setOpen(o => !o)}>
        <span className={selected ? 'ss-value' : 'ss-placeholder'}>
          {selected ? selected[labelKey] : placeholder}
        </span>
        <span className="ss-arrow">{open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div className="ss-dropdown">
          <input
            className="ss-search"
            placeholder="Search..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
          />
          <div className="ss-list">
            <div className="ss-item ss-clear" onClick={() => select({ [valueKey]: '', [labelKey]: '' })}>
              — Clear selection —
            </div>
            {filtered.length === 0 && <div className="ss-empty">No results</div>}
            {filtered.map(o => (
              <div
                key={o[valueKey]}
                className={`ss-item ${o[valueKey] === value ? 'ss-selected' : ''}`}
                onClick={() => select(o)}
              >
                {o[labelKey]}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchSelect;
