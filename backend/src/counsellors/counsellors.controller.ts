import { Controller, Get } from '@nestjs/common';
import { CounsellorService } from './counsellors.service.js';

@Controller('api/counsellors')
export class CounsellorController {
  constructor(private counsellorService: CounsellorService) {}

  @Get()
  async getCounsellors() {
    const counsellors = await this.counsellorService.findAll();
    return counsellors.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      specialty: this.getSpecialty(c.type),
      org: this.getOrg(c.type),
      languages: this.getLanguages(c.name),
      online: true, // Mock for demo
    }));
  }

  private getSpecialty(type: string): string {
    const specs: Record<string, string> = {
      lawyer: 'ሕግ ወይም ጥበቃ ትዕዛዝ',
      psychologist: 'ስሜታዊ ድጋፍ',
      social_worker: 'ተግባራዊ ርዳታ',
      health_worker: 'የሥነ-ተዋልዶ ጤና',
    };
    return specs[type] ?? '';
  }

  private getOrg(type: string): string {
    const orgs: Record<string, string> = {
      lawyer: 'EWLA',
      psychologist: 'EWLA',
      social_worker: 'Addis Caring',
      health_worker: 'One Stop',
    };
    return orgs[type] ?? '';
  }

  private getLanguages(name: string): string[] {
    // Simple heuristic: if name has certain patterns, include English
    const hasEnglish = name.includes('ዶ/ር') || name.includes('ጽ/ሰ');
    return hasEnglish ? ['Amharic', 'English'] : ['Amharic'];
  }
}
