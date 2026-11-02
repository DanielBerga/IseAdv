import { parseRegionContent, regionRules } from '@isekai/shared';
import compiled from '../../../content/generated/technical.json';
import adventure from '../../../content/generated/adventure.json';

export const regionKey = new URLSearchParams(location.search).get('region') === 'technical' ? 'technical' : 'adventure';
const selected = regionKey === 'technical' ? compiled : adventure;
export const content = parseRegionContent(selected.content, `content/generated/${regionKey}.json`);
export const region = regionRules(content);
export const regionRevision = selected.rulesHash;
