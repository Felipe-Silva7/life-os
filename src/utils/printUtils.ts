/**
 * Utilitário para acionar a impressão e exportação de PDF nativa do navegador
 */

export function triggerPrint(documentTitle?: string) {
  const originalTitle = document.title
  if (documentTitle) {
    document.title = documentTitle
  }

  window.print()

  if (documentTitle) {
    // Restaurar título após impressão
    setTimeout(() => {
      document.title = originalTitle
    }, 1000)
  }
}
