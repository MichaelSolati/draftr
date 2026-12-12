import {draftrPrismLanguage, draftrSyntaxPrismLanguage} from '@draftr/theme';
import {Prism} from 'prism-react-renderer';

const prismLanguages = (
  Prism as unknown as {languages: Record<string, unknown>}
).languages;

prismLanguages.draftr = draftrPrismLanguage;
prismLanguages.draftrDSL = draftrPrismLanguage;
prismLanguages['draftr-syntax'] = draftrSyntaxPrismLanguage;
