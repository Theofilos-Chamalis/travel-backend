import {
  Field,
  ID,
  InputType,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { IsEmail, IsInt, IsUUID, Max, MaxLength, Min } from 'class-validator';

export enum BookingStatus {
  Held = 'held',
  Confirmed = 'confirmed',
  Expired = 'expired',
}

registerEnumType(BookingStatus, { name: 'BookingStatus' });

@InputType()
export class CreateBookingInput {
  @Field(() => ID)
  @IsUUID()
  destinationId: string;

  @Field()
  @IsEmail()
  @MaxLength(256)
  email: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(5)
  seats: number;
}

@ObjectType()
export class Booking {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  destinationId: string;

  @Field()
  email: string;

  @Field(() => Int)
  seats: number;

  /** Price of all seats when the booking was made, in cents */
  @Field(() => Int)
  totalCents: number;

  @Field(() => BookingStatus)
  status: BookingStatus;

  @Field()
  createdAt: Date;

  /** An unconfirmed booking gives its seats back at this time */
  @Field()
  expiresAt: Date;
}
