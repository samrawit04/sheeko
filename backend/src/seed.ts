import dataSource from './data-source.js';
import { CounsellorService } from './counsellors/counsellors.service.js';

async function seed() {
  await dataSource.initialize();
  try {
    const counsellorService = new CounsellorService(
      dataSource.getRepository('Counsellor'),
    );
    await counsellorService.seed();
    console.log('Seeded counsellors');
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

await seed();
