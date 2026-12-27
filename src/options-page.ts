import { startOptions } from './options';
import { offerUpdate } from './version-nueva';

void startOptions(document, chrome.storage.local).then(() => offerUpdate(document));
