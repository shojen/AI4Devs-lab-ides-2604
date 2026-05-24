import es from '../../i18n/locales/es.json';
import en from '../../i18n/locales/en.json';

function keys(obj: any, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null
      ? keys(v, `${prefix}${k}.`)
      : [`${prefix}${k}`]
  );
}

describe('i18n locales', () => {
  it('es and en have the same set of keys', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });
});
