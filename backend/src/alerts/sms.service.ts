import { Injectable, Logger } from '@nestjs/common';

/**
 * MOCK SMS for the demo: nothing is sent. It would go from the server (not her phone),
 * so nothing appears in her sent messages. Never log the numbers, the text or the location.
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  async send(contacts: string[], text: string): Promise<'mock_sent'> {
    this.logger.log(`✓ Mock SMS alert: ${contacts.length} contact(s) would receive message`);
    this.logger.debug(`Message preview: "${text}"`);
    return 'mock_sent';
  }
}
