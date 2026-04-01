import { rimraf } from 'rimraf';
import fs from 'fs';
import path from 'path';

const dir = 'src/app/@services/gen';

for (const file of fs.readdirSync(dir)) {
    if (file !== 'api.json') {
        await rimraf(path.join(dir, file));
    }
}
