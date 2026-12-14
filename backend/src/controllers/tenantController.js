const Tenant = require('../models/Tenant');
const Room = require('../models/Room');

// @desc    Get all tenants
// @route   GET /api/tenants
exports.getTenants = async (req, res, next) => {
  try {
    const { isActive } = req.query;
    const filter = {};
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const tenants = await Tenant.find(filter)
      .populate('room', 'roomNumber floor status')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: tenants.length, data: tenants });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single tenant
// @route   GET /api/tenants/:id
exports.getTenant = async (req, res, next) => {
  try {
    const tenant = await Tenant.findById(req.params.id)
      .populate('room', 'roomNumber floor type monthlyRent status');

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'ไม่พบผู้เช่า' });
    }

    res.json({ success: true, data: tenant });
  } catch (error) {
    next(error);
  }
};

const ALLOWED_TENANT_FIELDS = [
  'firstName',
  'lastName',
  'phone',
  'idCard',
  'room',
  'moveInDate',
  'moveOutDate',
  'isActive'
];

const pickTenantFields = (body) => {
  const data = {};
  for (const field of ALLOWED_TENANT_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  if (data.room === '') data.room = null;
  return data;
};

// @desc    Create tenant & assign to room
// @route   POST /api/tenants
exports.createTenant = async (req, res, next) => {
  try {
    const tenantData = pickTenantFields(req.body);
    const tenant = await Tenant.create(tenantData);

    // If room is assigned, update room status
    if (tenantData.room) {
      await Room.findByIdAndUpdate(tenantData.room, {
        status: 'occupied',
        tenant: tenant._id
      });
    }

    const populatedTenant = await Tenant.findById(tenant._id)
      .populate('room', 'roomNumber floor status');

    res.status(201).json({ success: true, data: populatedTenant });
  } catch (error) {
    next(error);
  }
};

// @desc    Update tenant
// @route   PUT /api/tenants/:id
exports.updateTenant = async (req, res, next) => {
  try {
    const updates = pickTenantFields(req.body);
    const oldTenant = await Tenant.findById(req.params.id);
    if (!oldTenant) {
      return res.status(404).json({ success: false, message: 'ไม่พบผู้เช่า' });
    }

    const oldRoomId = oldTenant.room ? String(oldTenant.room) : null;
    const isDeactivating = updates.isActive === false && oldTenant.isActive === true;

    // If tenant is being deactivated (moved out)
    if (isDeactivating) {
      if (oldRoomId) {
        await Room.findByIdAndUpdate(oldRoomId, {
          status: 'available',
          tenant: null
        });
      }
      updates.moveOutDate = updates.moveOutDate || new Date();
      updates.room = null;
    } else if (updates.room !== undefined) {
      const newRoomId = updates.room ? String(updates.room) : null;
      if (newRoomId !== oldRoomId) {
        // Free old room if tenant previously had one
        if (oldRoomId) {
          await Room.findByIdAndUpdate(oldRoomId, {
            status: 'available',
            tenant: null
          });
        }
        // Assign new room if provided
        if (newRoomId) {
          await Room.findByIdAndUpdate(newRoomId, {
            status: 'occupied',
            tenant: oldTenant._id
          });
        }
      }
    }

    const tenant = await Tenant.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    }).populate('room', 'roomNumber floor status');

    res.json({ success: true, data: tenant });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete tenant
// @route   DELETE /api/tenants/:id
exports.deleteTenant = async (req, res, next) => {
  try {
    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'ไม่พบผู้เช่า' });
    }

    // Free the room
    if (tenant.room) {
      await Room.findByIdAndUpdate(tenant.room, {
        status: 'available',
        tenant: null
      });
    }

    await Tenant.findByIdAndDelete(req.params.id);
    res.json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
