// Both views use the same stanza and line boundaries as the text in the archive.
function ipaStanzas(el) {
  return el.dataset.ipa.split('\n\n').map(stanza => stanza.split('\n'));
}
function ipaLine(phones, lang) {
  const small = document.createElement('small');
  small.className = 'ipa-line';
  small.lang = lang === 'en' ? 'en-GB-fonipa' : 'pt-BR-fonipa';
  small.textContent = '/' + phones + '/';
  return small;
}
function ipaGuide(english) {
  const note = document.createElement('div');
  note.className = 'ipa-guide';
  note.lang = english ? 'en' : 'pt-BR';
  note.textContent = english
    ? 'Broad IPA · Brazilian Portuguese and British English. ˈ marks the stressed syllable.'
    : 'IPA amplo · Português brasileiro e inglês britânico. ˈ marca a sílaba tônica.';
  return note;
}
