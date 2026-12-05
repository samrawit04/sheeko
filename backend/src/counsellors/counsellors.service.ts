import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Counsellor } from '../counsellors/counsellor.entity.js';

@Injectable()
export class CounsellorService {
  constructor(
    @InjectRepository(Counsellor)
    private counsellorRepo: Repository<Counsellor>,
  ) {}

  async findAll() {
    return this.counsellorRepo.find({
      order: { type: 'ASC', name: 'ASC' },
    });
  }

  async getCounsellorById(id: string) {
    return this.counsellorRepo.findOne({ where: { id } });
  }

  async seed() {
    const count = await this.counsellorRepo.count();
    if (count > 0) return; // Already seeded

    const counsellors = [
      {
        name: 'ሐና',
        type: 'lawyer' as const,
      },
      {
        name: 'ሚለ',
        type: 'lawyer' as const,
      },
      {
        name: 'ሰላማዊት',
        type: 'psychologist' as const,
      },
      {
        name: 'ታምራት',
        type: 'psychologist' as const,
      },
      {
        name: 'ትዕግስት',
        type: 'social_worker' as const,
      },
      {
        name: 'እግዚአብሄር',
        type: 'social_worker' as const,
      },
      {
        name: 'ዶ/ር ሊዲያ',
        type: 'health_worker' as const,
      },
      {
        name: 'ጽ/ሰ ሪበካ',
        type: 'health_worker' as const,
      },
    ];

    for (const c of counsellors) {
      await this.counsellorRepo.insert(c);
    }
  }
}

