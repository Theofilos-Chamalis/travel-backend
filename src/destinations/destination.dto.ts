import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

@ObjectType()
@InputType('MoodsInput')
export class Moods {
  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(100)
  nature: number;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(100)
  relax: number;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(100)
  history: number;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(100)
  culture: number;

  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(100)
  party: number;
}

@InputType()
export class CreateDestinationInput {
  @Field()
  @MaxLength(256)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lower-case words joined by hyphens',
  })
  slug: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @Field()
  @IsString()
  @IsNotEmpty()
  description: string;

  /** First day, as YYYY-MM-DD */
  @Field()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  startsOn: string;

  /** Last day, as YYYY-MM-DD */
  @Field()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  endsOn: string;

  /** Price per person, in cents */
  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(10_000_000)
  priceCents: number;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(1000)
  capacity: number;

  @Field(() => Moods)
  @IsDefined()
  @ValidateNested()
  @Type(() => Moods)
  moods: Moods;
}

@ObjectType()
export class Destination {
  @Field(() => ID)
  id: string;

  @Field()
  slug: string;

  @Field()
  name: string;

  @Field()
  description: string;

  @Field()
  startsOn: string;

  @Field()
  endsOn: string;

  /** Price per person, in cents */
  @Field(() => Int)
  priceCents: number;

  @Field(() => Int)
  capacity: number;

  /** Seats that are neither booked nor held by an unpaid booking */
  @Field(() => Int)
  seatsAvailable: number;

  @Field(() => Moods)
  moods: Moods;
}
