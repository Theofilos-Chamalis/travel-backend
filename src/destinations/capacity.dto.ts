import { ArgsType, Field, Int } from '@nestjs/graphql';
import { IsInt, Max, Min } from 'class-validator';

@ArgsType()
export class CapacityDto {
  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(1000)
  capacity: number;
}
