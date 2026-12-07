import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Register } from './register';
import { testProviders } from '../../testing/test-providers';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;

  const good = { name: 'Test Person', username: 'test_person', email: 'test@example.com',
                 password: 'secret123', confirm: 'secret123', terms: true };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should be invalid when empty', () => {
    expect(component.registerForm.valid).toBeFalse();
  });

  it('should be valid with good details', () => {
    component.registerForm.setValue(good);
    expect(component.registerForm.valid).toBeTrue();
  });

  it('our passwordsMatch validator should catch different passwords', () => {
    component.registerForm.setValue({ ...good, confirm: 'different1' });
    expect(component.registerForm.hasError('mismatch')).toBeTrue();
  });

  it('should refuse a bad username and a short password', () => {
    component.registerForm.setValue({ ...good, username: 'A b', password: 'short', confirm: 'short' });
    expect(component.registerForm.get('username')!.valid).toBeFalse();
    expect(component.registerForm.get('password')!.valid).toBeFalse();
  });

  it('should need the terms ticked', () => {
    component.registerForm.setValue({ ...good, terms: false });
    expect(component.registerForm.valid).toBeFalse();
  });

  it('should POST the details as form data to /register', () => {
    component.registerForm.setValue(good);
    component.onSubmit();
    const req = TestBed.inject(HttpTestingController).expectOne('http://localhost:5001/api/v1.0/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.get('username')).toBe('test_person');
    expect(req.request.body.has('confirm')).toBeFalse();      // never sent
  });
});
