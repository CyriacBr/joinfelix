import {add} from 'date-fns';
import {createLease, createPayment, createTenant} from '../../factories';
import Tenant from '../tenant.entity';

describe('Tenant', () => {
  it('name should be required', async () => {
    expect.assertions(2);
    try {
      await createTenant({name: null});
    } catch (error) {
      expect(error.message).toMatch('NOT NULL');
      expect(error.message).toMatch('tenant.name');
    }
  });

  it('email should be required', async () => {
    expect.assertions(2);
    try {
      await createTenant({email: null});
    } catch (error) {
      expect(error.message).toMatch('NOT NULL');
      expect(error.message).toMatch('tenant.email');
    }
  });

  it('email should be unique', async () => {
    expect.assertions(3);
    await createTenant({email: 'Tenant1@onfelix.com'});
    try {
      await createTenant({email: 'Tenant1@onfelix.com'});
    } catch (error) {
      expect(error.message).toMatch('UNIQUE');
      expect(error.message).toMatch('tenant.email');
    }
    await createTenant({email: 'Tenant2@onfelix.com'});
    const res = await Tenant.find();
    expect(res.length).toBe(2);
  });

  it('should return id and timestamps on create', async () => {
    const tenant = await createTenant();
    expect(tenant).toHaveProperty('id');
    expect(tenant).toHaveProperty('createdAt');
    expect(tenant).toHaveProperty('updatedAt');
  });

  it('getActiveLease() should work', async () => {
    const fewDaysAgo = add(new Date(), {days: -3});
    const tenant = await createTenant();
    const lease = await createLease({tenantId: tenant.id, start: fewDaysAgo});

    const activeLease = await tenant.getActiveLease();
    expect(activeLease).not.toBeNull();
    expect(activeLease!.id).toEqual(lease.id);
  });

  it('isRentLate() should return false for a valid payment', async () => {
    const fewDaysAgo = add(new Date(), {days: -3});
    const tenant = await createTenant();
    await createLease({tenantId: tenant.id, start: fewDaysAgo, paymentDueDate: 5});
    const day3OfTheMonth = new Date();
    day3OfTheMonth.setDate(3);
    await createPayment({tenantId: tenant.id, paymentDate: day3OfTheMonth});

    expect(await tenant.isRentLate()).toEqual(false);
  });

  it('isRentLate() should return true with no valid payment', async () => {
    const fewDaysAgo = add(new Date(), {days: -3});
    const tenant = await createTenant();
    await createLease({tenantId: tenant.id, start: fewDaysAgo, paymentDueDate: 5});

    // no payment exist
    expect(await tenant.isRentLate()).toEqual(true);

    // for an existing payment, but invalid
    const day7OfTheMonth = new Date();
    day7OfTheMonth.setDate(7);
    await createPayment({tenantId: tenant.id, paymentDate: day7OfTheMonth});

    expect(await tenant.isRentLate()).toEqual(true);
  });
});
