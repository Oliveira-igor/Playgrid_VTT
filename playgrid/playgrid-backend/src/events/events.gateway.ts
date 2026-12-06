import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';

@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway {
  @SubscribeMessage('rollDice')
  handleRollDice(@MessageBody() data: { sides: number }) {
    const result = Math.floor(Math.random() * data.sides) + 1;
    return { event: 'rollDice', data: `Resultado: ${result}` };
  }
}
