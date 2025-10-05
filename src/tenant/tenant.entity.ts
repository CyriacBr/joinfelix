import {startOfMonth} from 'date-fns';
import {ObjectType, Field, Int} from 'type-graphql';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  BaseEntity,
  CreateDateColumn,
  UpdateDateColumn,
  MoreThanOrEqual,
  IsNull,
  LessThanOrEqual,
  Or,
  Between,
} from 'typeorm';
import Lease from '../lease/lease.entity';
import Payment from '../payment/payment.entity';

@ObjectType()
@Entity()
class Tenant extends BaseEntity {
  @Field(() => Int)
  @PrimaryGeneratedColumn()
  id!: number;

  @Field()
  @Column()
  name!: string;

  @Field()
  @Column({unique: true})
  email!: string;

  @Field()
  @CreateDateColumn()
  createdAt!: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt!: Date;

  async getActiveLease(): Promise<Lease | null> {
    const currentDate = new Date();
    const lease = await Lease.findOne({
      where: {
        tenantId: this.id,
        start: LessThanOrEqual(currentDate),
        end: Or(IsNull(), MoreThanOrEqual(currentDate)),
      },
    });

    return lease;
  }

  async isRentLate(): Promise<boolean | null> {
    const activeLease = await this.getActiveLease();
    if (!activeLease || !activeLease.paymentDueDate) {
      return null; // we can't automatically tell if rent is overdue
    }

    const startOfMonthDate = startOfMonth(new Date());
    const dueDate = startOfMonth(new Date());
    dueDate.setDate(activeLease.paymentDueDate);
    const monthPayment = await Payment.findOne({
      where: {
        tenantId: this.id,
        paymentDate: Between(startOfMonthDate, dueDate),
      },
    });
    if (!monthPayment) {
      // no payment, rent is late
      return true;
    }

    return false;
  }
}

export default Tenant;
