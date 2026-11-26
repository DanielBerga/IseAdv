import { parseRegionContent, regionRules } from '@isekai/shared';
import compiled from '../../../content/generated/technical.json';
import adventure from '../../../content/generated/adventure.json';
import continent from '../../../content/generated/continent.json';

const param = new URLSearchParams(location.search).get('region');
export const regionKey = param === 'technical' || param === 'adventure' || param === 'continent'
  ? param
  : location.pathname.endsWith('/play.html') ? 'continent' : 'adventure';
const selected = regionKey === 'technical' ? compiled : regionKey === 'continent' ? continent : adventure;
export const content = parseRegionContent(selected.content, `content/generated/${regionKey}.json`);
export const region = regionRules(content);
export const regionRevision = selected.rulesHash;
