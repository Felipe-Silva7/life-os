// Antes da primeira pintura, para não piscar o tema errado.
try { const t = localStorage.getItem('tema'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t } catch {}
