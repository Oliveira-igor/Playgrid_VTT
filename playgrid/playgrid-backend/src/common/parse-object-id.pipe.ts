import {
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!/^[\da-f]{24}$/i.test(value)) {
      throw new BadRequestException('ID MongoDB inválido');
    }

    return value;
  }
}
